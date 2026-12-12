
import ForgotPasswordForm from "@/components/auth/ForgotPasswordForm";
import BrandLockup from "@/components/layout/BrandLockup";

export const metadata = {
  title: "Forgot Password | SAMB's Laundry & Klinin Services",
  description: "Request a secure password reset link for your SAMB's account.",
};

export default function ForgotPasswordPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-gray-50 px-4 py-12">
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-sm sm:p-8">
        <div className="mb-8 flex justify-center">
          <BrandLockup href="/" size="md" />
        </div>

        <ForgotPasswordForm />
      </div>
    </main>
  );
}
