import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Eye, EyeOff as EyeClosed } from "lucide-react";
import { RegisterSchema, type RegisterFormData } from "@/data/models/User";
import { callApi, fetchCsrfCookie } from "@/services";
import { API_ENDPOINTS } from "@/data/constants/endpoints";
import { RequestMethod } from "@/data/constants/methods";
import { translate } from "@/i18n/translate";
import "@/marketing/register-account.css";

const RegisterPage = () => {
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<RegisterFormData>({
    resolver: zodResolver(RegisterSchema),
    defaultValues: { name: "", email: "", password: "", password_confirmation: "" },
  });

  const onSubmit = async (data: RegisterFormData) => {
    setIsSubmitting(true);
    setSubmitError(null);
    try {
      await fetchCsrfCookie();
      const response = await callApi({
        url: API_ENDPOINTS.AUTH.REGISTER,
        method: RequestMethod.POST,
        shouldPopError: false,
        shouldPopSuccess: false,
        data: {
          name: data.name,
          email: data.email,
          password: data.password,
          password_confirmation: data.password_confirmation,
        },
      });

      const body = response.data as {
        message?: string;
        email?: string;
        requires_email_verification?: boolean;
        errors?: Partial<Record<keyof RegisterFormData, string[]>>;
      };
      if (response.ok) {
        if (body?.requires_email_verification) {
          navigate("/verify-email", {
            replace: true,
            state: { email: body?.email ?? data.email },
          });
        } else {
          navigate("/login", {
            replace: true,
            state: { registered: true, email: body?.email ?? data.email },
          });
        }
      } else if (response.status === 429) {
        setSubmitError(translate("common.tooManyAttempts"));
      } else if ((response.status ?? 0) >= 500) {
        setSubmitError(translate("common.unexpectedError"));
      } else {
        const fieldErrors = body?.errors;
        if (fieldErrors) {
          (Object.keys(fieldErrors) as (keyof RegisterFormData)[]).forEach((field) => {
            const message = fieldErrors[field]?.[0];
            if (message) setError(field, { message });
          });
        }
        const firstFieldMessage = fieldErrors
          ? Object.values(fieldErrors).flat().find((message) => Boolean(message))
          : undefined;
        setSubmitError(firstFieldMessage || body?.message || "Registration failed. Please try again.");
      }
    } catch {
      setSubmitError("An error occurred. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main id="main-content" className="register-account">
      <section className="page-intro compact">
        <div className="container">
          <p className="actions" style={{ marginTop: 0 }}>
            <Link className="text-link" to="/">
              Back to Raad website
            </Link>
          </p>
          <span className="eyebrow">Student account</span>
          <h1>
            Create your <em>Raad</em> account.
          </h1>
          <p>Sign up to explore courses and continue into the learning portal. You can complete your student profile when you enrol.</p>
        </div>
      </section>
      <section className="section section-tight">
        <div className="container contact-grid">
          <div className="contact-copy">
            <h2>
              One account
              <br />
              for your studies.
            </h2>
            <p>Use the same email you want on your student record. After sign-up you can sign in, browse courses, and open your learning when a class is available.</p>
            <p className="account-switch">
              Already have an account? <Link to="/login">Sign in</Link>
            </p>
          </div>
          <form className="enquiry-form" onSubmit={handleSubmit(onSubmit)}>
            <span className="eyebrow">Get started</span>
            <h2>Create an account</h2>
            <p>Name, email, and a password are enough to begin.</p>
            <fieldset disabled={isSubmitting}>
              <legend className="sr-only">Create your Raad account</legend>
              {submitError ? (
                <div className="form-error" role="alert">
                  <p>{submitError}</p>
                </div>
              ) : null}
              <label>
                Full name
                <input id="name" type="text" autoComplete="name" placeholder="Your full name" {...register("name")} />
                {errors.name ? <span className="field-error">{errors.name.message}</span> : null}
              </label>
              <label>
                Email address
                <input id="email" type="email" autoComplete="email" placeholder="you@example.com" {...register("email")} />
                {errors.email ? <span className="field-error">{errors.email.message}</span> : null}
              </label>
              <label>
                Password
                <span className="register-password">
                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="new-password"
                    placeholder="At least 8 characters"
                    {...register("password")}
                  />
                  <button
                    type="button"
                    className="register-password-toggle"
                    onClick={() => setShowPassword((current) => !current)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? <EyeClosed size={18} /> : <Eye size={18} />}
                  </button>
                </span>
                {errors.password ? <span className="field-error">{errors.password.message}</span> : null}
              </label>
              <label>
                Confirm password
                <input
                  id="password_confirmation"
                  type="password"
                  autoComplete="new-password"
                  placeholder="Confirm your password"
                  {...register("password_confirmation")}
                />
                {errors.password_confirmation ? (
                  <span className="field-error">{errors.password_confirmation.message}</span>
                ) : null}
              </label>
              <button className="button primary" type="submit" disabled={isSubmitting}>
                {isSubmitting ? "Creating account…" : "Create account"}
              </button>
            </fieldset>
          </form>
        </div>
      </section>
    </main>
  );
};

export default RegisterPage;
