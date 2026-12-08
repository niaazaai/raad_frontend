import { create } from "zustand";
import { callApi, fetchCsrfCookie } from "@/services";
import { User } from "@/data/models/User";
import { API_ENDPOINTS } from "@/data/constants/endpoints";
import { AuthStatus } from "@/data/enums";
import { RequestMethod } from "@/data/constants/methods";
import { translate } from "@/i18n/translate";
import { applyUserUiPreferences } from "@/features/auth/applyUserUiPreferences";

/**
 * Auth store state interface
 */
export interface AuthState {
  user: User | null;
  permissions: string[];
  status: AuthStatus;
  error: string | null;

  // Actions
  setUser: (user: User | null) => void;
  setPermissions: (permissions: string[]) => void;
  fetchUser: () => Promise<void>;
  login: (email: string, password: string, remember?: boolean) => Promise<boolean>;
  logout: () => Promise<void>;
  clearAuth: () => void;
}

/**
 * Auth store using Zustand
 *
 * Manages authentication state including:
 * - Current user
 * - Permissions
 * - Auth status (loading, authenticated, etc.)
 * - Login/logout actions
 */
let fetchUserInFlight: Promise<void> | null = null;

export const useAuthStore = create<AuthState>()((set, get) => ({
  // Initial state
  user: null,
  permissions: [],
  status: AuthStatus.IDLE,
  error: null,

  // Set user directly
  setUser: (user) => {
    set({
      user,
      status: user ? AuthStatus.AUTHENTICATED : AuthStatus.UNAUTHENTICATED,
    });
  },

  // Set permissions
  setPermissions: (permissions) => {
    set({ permissions });
  },

  // Fetch current user from API. One in-flight call is shared so the public
  // site and the protected shell do not race each other.
  fetchUser: async () => {
    if (fetchUserInFlight) return fetchUserInFlight;

    const refresh = get().status === AuthStatus.AUTHENTICATED;
    fetchUserInFlight = (async () => {
    if (!refresh) {
      set({ status: AuthStatus.LOADING, error: null });
    }

    try {
      const response = await callApi<User>({
        url: API_ENDPOINTS.AUTH.ME,
        method: RequestMethod.GET,
        shouldPopError: false,
      });

      if (response.ok && response.data?.data) {
        const userData = response.data.data;
        applyUserUiPreferences(userData);
        set({
          user: userData,
          permissions: userData.permissions || [],
          status: AuthStatus.AUTHENTICATED,
          error: null,
        });
      } else {
        set({
          user: null,
          permissions: [],
          status: AuthStatus.UNAUTHENTICATED,
          error: null,
        });
      }
    } catch {
      set({ user: null, permissions: [], status: AuthStatus.FAILED, error: "Failed to fetch user" });
    } finally {
      fetchUserInFlight = null;
    }
    })();

    return fetchUserInFlight;
  },

  // Login with email and password
  login: async (email: string, password: string, remember = false): Promise<boolean> => {
    set({ status: AuthStatus.LOADING, error: null });

    try {
      await fetchCsrfCookie();

      const response = await callApi<User>({
        url: API_ENDPOINTS.AUTH.LOGIN,
        method: RequestMethod.POST,
        data: { email, password, remember },
        shouldPopError: false,
        shouldPopSuccess: false,
      });

      const data = response.data as { data?: User };

      if (response.ok && data?.data) {
        const userData = data.data;
        applyUserUiPreferences(userData);
        set({
          user: userData,
          permissions: userData.permissions || [],
          status: AuthStatus.AUTHENTICATED,
          error: null,
        });
        return true;
      }

      const status = response.status ?? 0;
      const apiMessage =
        (response.data as { message?: string })?.message ||
        (response.data as { errors?: { email?: string[] } })?.errors?.email?.[0] ||
        "";
      let error = translate("auth.invalidCredentials");
      if (status === 429) {
        error = translate("common.tooManyAttempts");
      } else if (status === 419) {
        error = "Session expired. Please refresh the page and try again.";
      } else if (status === 401 || status === 403) {
        error =
          apiMessage ||
          (status === 401 ? translate("auth.invalidCredentials") : translate("auth.signInBlocked"));
      } else if (status >= 500 || status === 0) {
        error = translate("common.unexpectedError");
      } else if (apiMessage) {
        error = apiMessage;
      }

      set({
        status: AuthStatus.UNAUTHENTICATED,
        error,
      });
      return false;
    } catch (error) {
      const message = error instanceof Error ? error.message : "Login failed";
      set({ status: AuthStatus.FAILED, error: message });
      return false;
    }
  },

  // Logout: invalidate the Sanctum session first, then clear local state.
  // Clearing before the POST races with hard navigations (NavUser / AuthWrapper)
  // and leaves the cookie alive — SessionBootstrap then re-auths on /login.
  logout: async () => {
    sessionStorage.setItem("raad.skipLoginRedirect", "1");
    try {
      await callApi({
        url: API_ENDPOINTS.AUTH.LOGOUT,
        method: RequestMethod.POST,
        shouldPopError: false,
      });
    } catch {
      // Still clear locally if the network call fails.
    } finally {
      get().clearAuth();
    }
  },

  // Clear all auth state
  clearAuth: () => {
    set({
      user: null,
      permissions: [],
      status: AuthStatus.UNAUTHENTICATED,
      error: null,
    });
  },
}));

/**
 * Selector for checking if user is authenticated
 */
export const selectIsAuthenticated = (state: AuthState) =>
  state.status === AuthStatus.AUTHENTICATED && state.user !== null;

/**
 * Selector for checking if auth is loading
 */
export const selectIsLoading = (state: AuthState) =>
  state.status === AuthStatus.LOADING || state.status === AuthStatus.IDLE;
