import { SubmitButton } from "@/components/SubmitButton";

export function DeleteForm({
  action,
  id,
  back,
  confirmText = "Delete this entry?",
}: {
  action: (formData: FormData) => void | Promise<void>;
  id: string;
  back: string;
  confirmText?: string;
}) {
  return (
    <form action={action}>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="back" value={back} />
      <SubmitButton className="text-rose-700" confirmText={confirmText}>Delete</SubmitButton>
    </form>
  );
}
