import { useEffect, useMemo, type ReactNode } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { Button, ImageDropzone, Input, Label } from "@/components/ui";
import { RequestMethod } from "@/data/constants/methods";
import { useMutationApi, useQueryApi } from "@/hooks";
import { useTranslation } from "@/i18n/useTranslation";

const AF_MOBILE = /^\+937\d{8}$/;

const GENDER_OPTIONS = [
  { value: "male", label: "Male" },
  { value: "female", label: "Female" },
  { value: "other", label: "Other" },
] as const;

const ACADEMIC_BACKGROUND_OPTIONS = [
  { value: "grade_12", label: "12th Grade" },
  { value: "undergraduate", label: "Undergraduate" },
  { value: "bachelor", label: "Bachelor" },
  { value: "master", label: "Master" },
  { value: "doctorate", label: "Doctorate" },
  { value: "other", label: "Other" },
] as const;

const fieldClass = "h-8 rounded-lg px-3 text-sm shadow-none";
const selectClass =
  "h-8 w-full rounded-lg border border-input bg-white px-3 text-sm text-[#071437] outline-none [color-scheme:light] focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 [&_option]:bg-white [&_option]:text-[#071437]";

interface StudentSelfProfile {
  first_name: string | null;
  last_name: string | null;
  father_name: string | null;
  phone_number: string | null;
  whatsapp_number: string | null;
  email: string | null;
  national_id: string | null;
  national_id_attachment_url: string | null;
  profile_image_url: string | null;
  gender: string | null;
  date_of_birth: string | null;
  acca_id: string | null;
  academic_background: string | null;
}

const schema = z.object({
  first_name: z.string().trim().min(1, "First name is required"),
  last_name: z.string().trim().min(1, "Last name is required"),
  father_name: z.string().optional(),
  gender: z.string().optional(),
  date_of_birth: z.string().optional(),
  phone_number: z
    .string()
    .trim()
    .min(1, "Phone number is required")
    .regex(AF_MOBILE, "Enter an Afghanistan mobile number, like +93701234567."),
  whatsapp_number: z
    .string()
    .optional()
    .refine((value) => {
      const phone = (value ?? "").trim();
      return phone === "" || AF_MOBILE.test(phone);
    }, { message: "Enter an Afghanistan WhatsApp number, like +93701234567." }),
  national_id: z.string().trim().min(1, "National ID is required"),
  academic_background: z.string().optional(),
  email: z.string().trim().email("Valid email is required"),
  acca_id: z.string().optional(),
  profile_image_file: z.custom<File | null>().optional(),
  national_id_attachment_file: z.custom<File | null>().optional(),
});

type ProfileValues = z.infer<typeof schema>;

const StudentProfileSettings = ({ emailFallback }: { emailFallback?: string | null }) => {
  const { t } = useTranslation();
  const profileQuery = useQueryApi<StudentSelfProfile | null>({
    queryKey: ["me", "student-profile"],
    url: "/me/student-profile",
    method: RequestMethod.GET,
  });
  const profile = profileQuery.data?.data ?? null;

  const form = useForm<ProfileValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      first_name: "",
      last_name: "",
      father_name: "",
      gender: "",
      date_of_birth: "",
      phone_number: "",
      whatsapp_number: "",
      national_id: "",
      academic_background: "",
      email: emailFallback ?? "",
      acca_id: "",
      profile_image_file: null,
      national_id_attachment_file: null,
    },
  });

  useEffect(() => {
    if (!profile && !emailFallback) return;
    form.reset({
      first_name: profile?.first_name ?? "",
      last_name: profile?.last_name ?? "",
      father_name: profile?.father_name ?? "",
      gender: profile?.gender ?? "",
      date_of_birth: profile?.date_of_birth?.slice(0, 10) ?? "",
      phone_number: profile?.phone_number ?? "",
      whatsapp_number: profile?.whatsapp_number ?? "",
      national_id: profile?.national_id ?? "",
      academic_background: profile?.academic_background ?? "",
      email: profile?.email || emailFallback || "",
      acca_id: profile?.acca_id ?? "",
      profile_image_file: null,
      national_id_attachment_file: null,
    });
  }, [profile, emailFallback, form]);

  const saveProfile = useMutationApi<StudentSelfProfile, ProfileValues>({
    url: "/me/student-profile",
    method: RequestMethod.PUT,
    hasFiles: true,
    shouldPopSuccess: false,
    invalidateKeys: [["me", "student-profile"]],
  });

  const profileImage = form.watch("profile_image_file");
  const nationalIdFile = form.watch("national_id_attachment_file");

  const onSubmit = form.handleSubmit(async (values) => {
    try {
      await saveProfile.mutateAsync(values);
      toast.success(t("settings.profileSaved"));
    } catch {
      // callApi shows the error
    }
  });

  const fieldError = (name: keyof ProfileValues) => form.formState.errors[name]?.message;

  const labels = useMemo(
    () => ({
      first: "First Name",
      last: "Last Name",
      father: "Father name",
      dob: "Date of Birth",
      phone: "Phone",
      whatsapp: "WhatsApp",
      nationalId: "National ID",
      gender: "Gender",
      email: "Email",
      acca: "ACCA ID",
      academic: "Academic Background",
    }),
    [],
  );

  return (
    <section className="space-y-3 rounded-xl border border-border bg-card p-4 shadow-sm">
      <h2 className="text-sm font-semibold text-foreground">Student Information</h2>
      <form onSubmit={(event) => void onSubmit(event)} className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <Field label={labels.first} error={fieldError("first_name")} required>
          <Input className={fieldClass} {...form.register("first_name")} />
        </Field>
        <Field label={labels.last} error={fieldError("last_name")} required>
          <Input className={fieldClass} {...form.register("last_name")} />
        </Field>
        <Field label={labels.father} error={fieldError("father_name")}>
          <Input className={fieldClass} {...form.register("father_name")} />
        </Field>
        <Field label={labels.dob} error={fieldError("date_of_birth")}>
          <Input type="date" className={fieldClass} {...form.register("date_of_birth")} />
        </Field>
        <Field label={labels.phone} error={fieldError("phone_number")} required>
          <Input className={fieldClass} dir="ltr" {...form.register("phone_number")} placeholder="+93701234567" />
        </Field>
        <Field label={labels.whatsapp} error={fieldError("whatsapp_number")}>
          <Input className={fieldClass} dir="ltr" {...form.register("whatsapp_number")} placeholder="+93701234567" />
        </Field>
        <Field label={labels.nationalId} error={fieldError("national_id")} required>
          <Input className={fieldClass} {...form.register("national_id")} />
        </Field>
        <Field label={labels.gender} error={fieldError("gender")}>
          <select className={selectClass} {...form.register("gender")}>
            <option value="">Select</option>
            {GENDER_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>{option.label}</option>
            ))}
          </select>
        </Field>
        <Field label={labels.email} error={fieldError("email")} required>
          <Input type="email" className={fieldClass} dir="ltr" {...form.register("email")} />
        </Field>
        <Field label={labels.acca} error={fieldError("acca_id")}>
          <Input className={fieldClass} {...form.register("acca_id")} />
        </Field>
        <Field label={labels.academic} error={fieldError("academic_background")}>
          <select className={selectClass} {...form.register("academic_background")}>
            <option value="">Select</option>
            {ACADEMIC_BACKGROUND_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>{option.label}</option>
            ))}
          </select>
        </Field>
        <div className="md:col-span-2 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <ImageDropzone
            dense
            zoneClassName="rounded-lg"
            accept="image/jpeg,image/png,image/webp,image/gif"
            label="Profile picture"
            hint="JPG, PNG, or WebP"
            value={profileImage ?? null}
            onSelect={(file) => form.setValue("profile_image_file", file)}
            previewMode="square"
            initialPreviewUrl={profile?.profile_image_url}
          />
          <ImageDropzone
            dense
            zoneClassName="rounded-lg"
            accept="image/jpeg,image/png,image/webp,application/pdf"
            label="National ID attachment"
            hint="Image or PDF"
            value={nationalIdFile ?? null}
            onSelect={(file) => form.setValue("national_id_attachment_file", file)}
            previewMode="square"
            mediaPreview="file"
            initialPreviewUrl={profile?.national_id_attachment_url}
          />
        </div>
        <div className="md:col-span-2 flex justify-end">
          <Button type="submit" size="sm" loading={saveProfile.isPending} disabled={saveProfile.isPending}>
            {t("settings.saveProfile")}
          </Button>
        </div>
      </form>
    </section>
  );
};

function Field({
  label,
  error,
  required,
  children,
}: {
  label: string;
  error?: string;
  required?: boolean;
  children: ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <Label>
        {label}
        {required ? <span className="text-destructive"> *</span> : null}
      </Label>
      {children}
      {error ? <p className="text-xs text-destructive">{error}</p> : null}
    </div>
  );
}

export default StudentProfileSettings;
