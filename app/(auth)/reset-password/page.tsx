
import ResetPasswordForm from "@/components/auth/ResetPasswordForm";
import BrandLockup from "@/components/layout/BrandLockup";

export const metadata = {
  title: "Reset Password | SAMB's Laundry & Klinin Services",
  description: "Securely reset your SAMB's account password.",
};

type ResetPasswordPageProps = {
  searchParams: Promise<{
    token?: string | string[];
  }>;
};

export default async function ResetPasswordPage({
  searchParams,
}: ResetPasswordPageProps) {
  const params = await searchParams;

  const token =
    typeof params.token === "string" ? params.token : "";

  return (
    <main className="flex min-h-screen items-center justify-center bg-gray-50 px-4 py-12">
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-sm sm:p-8">
        <div className="mb-8 flex justify-center">
          <BrandLockup href="/" size="md" />
        </div>

        <ResetPasswordForm token={token} />
      </div>
    </main>
  );
}
