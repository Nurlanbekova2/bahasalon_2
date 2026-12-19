import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { dictionaries } from "@/app/i18n";
import { CarPage } from "@/components/car-page";
import { JsonLd } from "@/components/json-ld";
import { getCar } from "@/lib/cars";
import { carName, finalPrice } from "@/lib/catalog";
import { getBranches } from "@/lib/site";
import type { CarDetails, PublicStatus } from "@/lib/types";

type Props = PageProps<"/cars/[id]">;

const AVAILABILITY: Record<PublicStatus, string> = {
  IN_STOCK: "InStock",
  IN_TRANSIT: "PreOrder",
  LOCKED_FOR_PAYMENT: "LimitedAvailability",
  RESERVED: "LimitedAvailability",
};

const structuredData = (car: CarDetails) => ({
  "@type": "Vehicle",
  name: carName(car),
  brand: car.brand,
  model: car.model,
  vehicleModelDate: String(car.year),
  mileageFromOdometer: { "@type": "QuantitativeValue", value: car.mileageKm, unitCode: "KMT" },
  offers: {
    "@type": "Offer",
    price: finalPrice(car),
    priceCurrency: "USD",
    availability: `https://schema.org/${AVAILABILITY[car.status]}`,
  },
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const car = await getCar((await params).id);
  if (!car) return { title: dictionaries.ru.notFound.title, robots: { index: false } };
  return {
    title: `${carName(car)}, $${finalPrice(car)}: Баха 777`,
    description: `${carName(car)}, ${car.city}. Характеристики, фото и расчёт кредита.`,
    robots: car.isDemo ? { index: false } : undefined,
  };
}

async function CarContent({ params }: Pick<Props, "params">) {
  const [car, branches] = await Promise.all([params.then(({ id }) => getCar(id)), getBranches()]);
  if (!car) notFound();
  return (
    <>
      {!car.isDemo && <JsonLd data={structuredData(car)} />}
      <CarPage key={car.id} car={car} branches={branches} />
    </>
  );
}

function Skeleton() {
  return (
    <div aria-hidden className="wrap grid animate-pulse gap-10 pt-20 pb-10 lg:grid-cols-[minmax(0,1.75fr)_minmax(0,1fr)]">
      <div className="aspect-[16/10] rounded-xl bg-card" />
      <div className="h-96 rounded-xl bg-card" />
    </div>
  );
}

export default function Page({ params }: Props) {
  return (
    <Suspense fallback={<Skeleton />}>
      <CarContent params={params} />
    </Suspense>
  );
}
