import { useState } from "react";
import { CircleUserRound, Loader2, LogOut, Pencil } from "lucide-react";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "@/hooks/use-toast";

const schema = z.object({
  name: z.string().trim().min(2, "Enter your full name.").max(100, "Use 100 characters or fewer."),
  phone: z
    .string()
    .trim()
    .max(20, "That phone number is too long.")
    .regex(/^[\d\s+\-()]+$/, "Use only numbers, spaces and + - ( ).")
    .refine(v => v.replace(/\D/g, "").length >= 10, "Enter at least 10 digits."),
});

type Errors = { name?: string; phone?: string; save?: string };

function EditForm({ name, phone, onCancel, onSaved }: { name: string; phone: string; onCancel: () => void; onSaved: () => void }) {
  const { updateDetails } = useAuth();
  const [values, setValues] = useState({ name, phone });
  const [errors, setErrors] = useState<Errors>({});
  const [saving, setSaving] = useState(false);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const result = schema.safeParse(values);
    if (!result.success) {
      const { fieldErrors } = result.error.flatten();
      setErrors({ name: fieldErrors.name?.[0], phone: fieldErrors.phone?.[0] });
      return;
    }
    setErrors({});
    setSaving(true);
    const { error } = await updateDetails(result.data.name!, result.data.phone!);
    setSaving(false);
    if (error) {
      setErrors({ save: "Your changes weren't saved. Check your internet connection and try again." });
      return;
    }
    toast({ title: "Profile saved" });
    onSaved();
  };

  const field = (key: "name" | "phone", label: string, type: string, autoComplete: string) => (
    <div>
      <Label htmlFor={`profile-${key}`} className="text-sm">{label}</Label>
      <Input
        id={`profile-${key}`}
        type={type}
        autoComplete={autoComplete}
        value={values[key]}
        onChange={e => setValues(v => ({ ...v, [key]: e.target.value }))}
        aria-invalid={!!errors[key]}
        aria-describedby={errors[key] ? `profile-${key}-error` : undefined}
        className="mt-1 h-11 text-base md:text-base"
      />
      {errors[key] && (
        <p id={`profile-${key}-error`} role="alert" className="mt-1 text-sm font-medium text-destructive">{errors[key]}</p>
      )}
    </div>
  );

  return (
    <form onSubmit={save} noValidate className="space-y-3">
      {field("name", "Name", "text", "name")}
      {field("phone", "Phone number", "tel", "tel")}
      {errors.save && <p role="alert" className="text-sm font-medium text-destructive">{errors.save}</p>}
      <div className="grid grid-cols-2 gap-2 pt-1">
        <Button type="button" variant="outline" className="h-11 text-base" disabled={saving} onClick={onCancel}>Cancel</Button>
        <Button type="submit" className="h-11 text-base" disabled={saving}>
          {saving && <Loader2 className="animate-spin" />} Save
        </Button>
      </div>
    </form>
  );
}

/** The reader's own details, and the way out. */
export default function ProfileMenu() {
  const { user, profile, signOut } = useAuth();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(false);

  const phone = profile?.phone && profile.phone !== "PENDING" ? profile.phone : "";
  const details = [
    ["Name", profile?.full_name?.trim() || "Not added"],
    ["Phone number", phone || "Not added"],
    ["Email", profile?.email ?? user?.email ?? "Not added"],
  ];

  return (
    <Popover
      open={open}
      onOpenChange={next => {
        setOpen(next);
        setEditing(false);
      }}
    >
      <PopoverTrigger
        aria-label="Profile"
        className="-mr-2 flex h-11 w-11 shrink-0 items-center justify-center rounded-full hover:bg-[#dce8ff]/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#dce8ff]"
      >
        <CircleUserRound aria-hidden className="h-7 w-7" strokeWidth={1.75} />
      </PopoverTrigger>
      <PopoverContent align="end" aria-label="Profile" className="w-[min(20rem,calc(100vw-1.5rem))] rounded-2xl p-4">
        {editing && profile ? (
          <EditForm name={profile.full_name ?? ""} phone={phone} onCancel={() => setEditing(false)} onSaved={() => setOpen(false)} />
        ) : (
          <>
            <dl className="space-y-3">
              {details.map(([label, value]) => (
                <div key={label}>
                  <dt className="text-sm leading-tight text-muted-foreground">{label}</dt>
                  <dd className="text-base font-semibold leading-snug [overflow-wrap:anywhere]">{value}</dd>
                </div>
              ))}
            </dl>
            <div className="mt-4 grid auto-cols-fr grid-flow-col gap-2">
              {profile && (
                <Button className="h-11 text-base" onClick={() => setEditing(true)}>
                  <Pencil /> Edit
                </Button>
              )}
              <Button variant="outline" className="h-11 text-base" onClick={signOut}>
                <LogOut /> Log out
              </Button>
            </div>
          </>
        )}
      </PopoverContent>
    </Popover>
  );
}
