import { redirect } from "next/navigation";
import { ClipboardList } from "lucide-react";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import dynamic from "next/dynamic";
import Skeleton from "@/components/ui/Skeleton";
import { RepeatBookingData } from "@/components/booking/BookingForm";

const BookingForm = dynamic(
  () => import("@/components/booking/BookingForm"),
  {
    loading: () => (
      <div className="space-y-6">
        <Skeleton className="h-20 w-full rounded-2xl" />
        <div className="grid gap-5 sm:grid-cols-2">
          <Skeleton className="h-12 w-full rounded-xl" />
          <Skeleton className="h-12 w-full rounded-xl" />
        </div>
        <Skeleton className="h-28 w-full rounded-xl" />
        <Skeleton className="h-12 w-48 rounded-xl bg-blue-900/30" />
      </div>
    ),
  }
);

type BookingPageProps = {
  searchParams: Promise<{ service?: string; repeat?: string; promo?: string }>;
};

export default async function BookingPage({
  searchParams,
}: BookingPageProps) {
  const query = await searchParams;

  // Preserve the selected service, repeat target, or promo code when the customer signs in.
  const queryParams = new URLSearchParams();
  if (query.service) queryParams.set("service", query.service);
  if (query.repeat) queryParams.set("repeat", query.repeat);
  if (query.promo) queryParams.set("promo", query.promo);
  const queryString = queryParams.toString();
  const bookingPath = queryString ? `/book?${queryString}` : "/book";

  const session = await auth();

  if (!session?.user) {
    redirect(`/login?callbackUrl=${encodeURIComponent(bookingPath)}`);
  }

  if (session.user.role !== "CUSTOMER") {
    redirect("/account");
  }

  const [services, repeatBooking, savedAddresses, customerAccount] = await Promise.all([
    db.service.findMany({
      where: { status: "ACTIVE" },
      select: {
        id: true,
        name: true,
        category: true,
        slug: true,
        description: true,
      },
      orderBy: [{ category: "asc" }, { name: "asc" }],
    }),
    query.repeat
      ? db.booking.findFirst({
          where: {
            id: query.repeat,
            customerId: session.user.id,
          },
          include: {
            service: {
              select: {
                id: true,
                name: true,
                category: true,
              },
            },
          },
        })
      : Promise.resolve(null),
    db.savedAddress.findMany({
      where: { userId: session.user.id },
      orderBy: [{ isDefault: "desc" }, { updatedAt: "desc" }],
      select: {
        id: true,
        label: true,
        address: true,
        landmark: true,
        isDefault: true,
      },
    }),
    db.user.findUnique({
      where: { id: session.user.id },
      select: { referralCreditBalance: true },
    }),
  ]);

  const selectedService = query.service
    ? services.find((service) => service.slug === query.service || service.id === query.service)
    : undefined;

  const repeatData: RepeatBookingData | undefined = repeatBooking
    ? {
        serviceId: repeatBooking.serviceId,
        serviceName: repeatBooking.service.name,
        category: repeatBooking.service.category,
        bookingNumber: repeatBooking.bookingNumber,
        address: repeatBooking.address,
        propertyType: repeatBooking.propertyType || undefined,
        numberOfRooms: repeatBooking.numberOfRooms ?? undefined,
        estimatedSize: repeatBooking.estimatedSize || undefined,
        specialInstructions: repeatBooking.specialInstructions || undefined,
        serviceDetails: (repeatBooking.serviceDetails as Record<string, unknown>) || undefined,
      }
    : undefined;

  return (
    <main className="min-h-screen bg-slate-50">
      <section className="bg-[#031c43] px-4 py-14 text-white sm:px-6 sm:py-16 lg:px-8">
        <div className="mx-auto max-w-4xl">
          <div className="inline-flex rounded-xl bg-white/10 p-3 text-blue-200">
            <ClipboardList size={28} />
          </div>

          <h1 className="mt-5 text-3xl font-black sm:text-4xl">
            {repeatData ? `Re-Book ${repeatData.serviceName}` : "Request a service"}
          </h1>

          <p className="mt-4 max-w-2xl leading-7 text-slate-300">
            {repeatData
              ? "We've pre-filled your service specifications and address from your previous booking. Choose your new appointment date and submit."
              : "Tell us what you need and when you would prefer the service. Our team will review your request and discuss availability and pricing before confirming your booking."}
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-4xl px-3 sm:px-6 lg:px-8 py-6 sm:py-10">
        <div className="rounded-2xl sm:rounded-3xl border border-slate-200 bg-white p-4 sm:p-8 shadow-sm">
          <div className="mb-7 border-b border-slate-100 pb-5">
            <p className="text-sm text-slate-500">Signed in as</p>
            <p className="mt-1 font-semibold text-slate-900">
              {session.user.name || session.user.email}
            </p>
          </div>

          <BookingForm
            services={services}
            initialServiceId={selectedService?.id}
            repeatData={repeatData}
            savedAddresses={savedAddresses}
            referralCreditBalance={Number(customerAccount?.referralCreditBalance ?? 0)}
            initialPromoCode={query.promo?.toUpperCase()}
          />
        </div>
      </section>
    </main>
  );
}
