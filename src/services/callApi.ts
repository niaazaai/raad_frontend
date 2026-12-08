import { ApiResponse as ApisauceResponse, ApisauceConfig } from "apisauce";
import { AxiosHeaders, type AxiosHeaderValue } from "axios";
import apiClient, { CSRF_COOKIE_PATH } from "./apiClient";
import { ApiResponse, ObjectAny } from "@/types";
import { RequestMethod } from "@/data/constants/methods";
import { translate } from "@/i18n/translate";
import { toast } from "sonner";

type CallApiProps<R> = {
  params?: ObjectAny;
  shouldPopError?: boolean;
  shouldPopSuccess?: boolean;
  hasFiles?: boolean;
  skipCsrf?: boolean;
  retryOn419?: boolean;
  tempData?: R;
} & Partial<ApisauceConfig>;

let csrfPromise: Promise<void> | null = null;

/**
 * Fetch CSRF cookie via Sanctum's built-in endpoint.
 * De-duplicates concurrent calls so only one request is in-flight at a time.
 */
export async function fetchCsrfCookie(): Promise<void> {
  if (csrfPromise) return csrfPromise;

  csrfPromise = (async () => {
    try {
      const response = await fetch(CSRF_COOKIE_PATH, {
        method: "GET",
        credentials: "include",
        headers: { Accept: "application/json" },
      });

      if (!response.ok) {
        throw new Error(`CSRF cookie fetch failed: ${response.status} ${response.statusText}`);
      }
    } finally {
      csrfPromise = null;
    }
  })();

  return csrfPromise;
}

/**
 * Check if the request method requires CSRF protection
 */
function requiresCsrf(method: string): boolean {
  const csrfMethods = [
    RequestMethod.POST,
    RequestMethod.PUT,
    RequestMethod.PATCH,
    RequestMethod.DELETE,
  ];
  return csrfMethods.includes(method.toUpperCase() as RequestMethod);
}

/**
 * Main API call function with Sanctum support
 *
 * Features:
 * - Automatic CSRF token handling for state-changing requests
 * - 419 (CSRF expired) retry logic
 * - Error toast notifications
 * - File upload support with FormData
 * - Full TypeScript support
 */
const callApi = async <R = ObjectAny>({
  method = RequestMethod.GET,
  data = {},
  params = {},
  headers = {},
  shouldPopError = true,
  shouldPopSuccess = true,
  hasFiles = false,
  skipCsrf = false,
  retryOn419 = true,
  ...props
}: CallApiProps<R>): Promise<ApisauceResponse<ApiResponse<R>, ApiResponse<R>>> => {
  // Fetch CSRF cookie before state-changing requests
  if (!skipCsrf && requiresCsrf(method)) {
    try {
      await fetchCsrfCookie();
    } catch {
      // Continue — request may still work if a valid cookie already exists
    }
  }

  // Handle file uploads - use FormData
  const processedData = hasFiles ? convertToFormData(data, method) : data;
  const requestHeaders = buildRequestHeaders(headers, processedData instanceof FormData);

  const response = await apiClient.any<ApiResponse<R>>({
    method: getRequestMethod(method, hasFiles),
    data: processedData,
    headers: requestHeaders,
    params,
    withCredentials: true,
    ...props,
  });

  if (response.status === 419 && retryOn419) {
    try {
      await fetchCsrfCookie();
      return callApi<R>({
        method,
        data,
        params,
        headers,
        shouldPopError,
        shouldPopSuccess,
        hasFiles,
        skipCsrf: true,
        retryOn419: false,
        ...props,
      });
    } catch {
      // Fall through to handleResponse so the 419 toast is shown
    }
  }

  // Handle response errors
  handleResponse<R>({
    response,
    shouldPopError,
    shouldPopSuccess,
  });

  return response;
};

/**
 * Handle API response - show success/error toasts
 */
type HandleResponseProps<T> = {
  response: ApisauceResponse<ApiResponse<T>, ApiResponse<T>>;
  shouldPopError?: boolean;
  shouldPopSuccess?: boolean;
};

const handleResponse = <T>({ response, shouldPopError, shouldPopSuccess = true }: HandleResponseProps<T>) => {
  if (response.ok) {
    // Show success message if provided
    if (shouldPopSuccess && response.data?.message && response.config?.method !== "get") {
      // Same id = same toast: a message fired twice (e.g. double submit, retry) is shown once.
      toast.success(response.data.message, { id: `api-success:${response.data.message}` });
    }
    return response;
  }

  // Don't show error for cancelled requests
  if (response.originalError?.message === "canceled") {
    return;
  }

  if (response.status === 429) {
    toast.error(translate("common.tooManyAttempts"), { id: "api-error-429" });
    return;
  }

  // Handle different error types
  if (!shouldPopError) return;

  if (response.status === 401) {
    // Unauthenticated - let auth store handle this
    return;
  }

  if (response.status === 419) {
    toast.error(
      response.data?.message ?? "Session expired. Please refresh the page and try again.",
      {
        id: "api-error",
      }
    );
    return;
  }

  if (response.status === 403) {
    toast.error("You do not have permission to perform this action", { id: "api-error" });
    return;
  }

  if (response.status === 404) {
    toast.error("Resource not found", { id: "api-error" });
    return;
  }

  if (response.status === 422) {
    // Validation errors - show first field error when present
    const errors = response.data?.errors;
    if (errors && typeof errors === "object") {
      const firstError = Object.values(errors)[0];
      if (Array.isArray(firstError) && typeof firstError[0] === "string") {
        toast.error(firstError[0], { id: "api-error" });
        return;
      }
    }
    toast.error(
      typeof response.data?.message === "string" && response.data.message
        ? response.data.message
        : "Validation failed",
      { id: "api-error" }
    );
    return;
  }

  // Never surface raw Laravel / SQL dumps in the UI
  if (response.status != null && response.status >= 500) {
    toast.error(translate("common.unexpectedError"), { id: "api-error" });
    return;
  }

  const rawMessage =
    (typeof response.data?.message === "string" && response.data.message) ||
    (typeof response.data?.error?.messages === "string" && response.data.error.messages) ||
    "";

  const looksLikeInternalError =
    /SQLSTATE|Illuminate\\|QueryException|Stack trace|Connection: mysql/i.test(rawMessage);

  toast.error(
    looksLikeInternalError || !rawMessage ? translate("common.unexpectedError") : rawMessage,
    {
      id: "api-error",
    }
  );
};

/**
 * Merge caller headers with the JSON default.
 * FormData must clear Content-Type (`false`) so the client sets the multipart boundary.
 * A bare `multipart/form-data` value drops the uploaded file.
 */
function buildRequestHeaders(
  headers: ApisauceConfig["headers"],
  isFormData: boolean,
): AxiosHeaders {
  const built = new AxiosHeaders();
  if (headers && typeof headers === "object") {
    for (const [key, value] of Object.entries(headers)) {
      if (value !== undefined) built.set(key, value as AxiosHeaderValue);
    }
  }

  if (isFormData) {
    built.set("Content-Type", false);
    return built;
  }

  if (!built.has("Content-Type") && !built.has("content-type")) {
    built.set("Content-Type", "application/json");
  }

  return built;
}

/**
 * Convert PUT to POST with _method override for file uploads
 * Laravel doesn't support file uploads in PUT requests
 */
const getRequestMethod = (method: string, hasFiles: boolean): string => {
  const upper = method.toUpperCase();
  if (hasFiles && (upper === RequestMethod.PUT || upper === RequestMethod.PATCH)) {
    return RequestMethod.POST;
  }
  return method;
};

/**
 * Convert data object to FormData for file uploads
 */
const convertToFormData = (data: ObjectAny, method: string): FormData => {
  const formData = new FormData();

  const upper = method.toUpperCase();
  if (upper === RequestMethod.PUT) {
    formData.append("_method", "PUT");
  }
  if (upper === RequestMethod.PATCH) {
    formData.append("_method", "PATCH");
  }

  // Recursively append data to FormData
  appendToFormData(formData, data);

  return formData;
};

/**
 * Recursively append data to FormData
 */
function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value) &&
    !(value instanceof File) &&
    !(value instanceof FileList)
  );
}

const appendToFormData = (formData: FormData, data: ObjectAny, parentKey = ""): void => {
  for (const key of Object.keys(data)) {
    const value = data[key];
    const formKey = parentKey ? `${parentKey}[${key}]` : key;

    if (value === null || value === undefined) {
      continue;
    }

    if (value instanceof File) {
      formData.append(formKey, value);
    } else if (value instanceof FileList) {
      Array.from(value).forEach((file, index) => {
        formData.append(`${formKey}[${index}]`, file);
      });
    } else if (Array.isArray(value)) {
      value.forEach((item, index) => {
        if (item instanceof File) {
          formData.append(`${formKey}[${index}]`, item);
        } else if (isPlainRecord(item)) {
          appendToFormData(formData, item, `${formKey}[${index}]`);
        } else if (item != null) {
          formData.append(`${formKey}[${index}]`, String(item));
        }
      });
    } else if (isPlainRecord(value)) {
      appendToFormData(formData, value, formKey);
    } else {
      formData.append(formKey, String(value));
    }
  }
};

export default callApi;
