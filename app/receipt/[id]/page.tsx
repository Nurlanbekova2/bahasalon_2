import type { Metadata } from "next";
import { io } from "next/cache";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { DocumentSkeleton } from "@/components/skeletons";
import { ReceiptView } from "@/components/receipt";
import { isUuid } from "@/lib/cars";
import { getReceipt } from "@/lib/receipts";

export const metadata: Metadata = { title: "Чек: Баха 777", robots: { index: false } };

/** Чек оплаты через Finik. Видят только плательщик и администратор. */
async function Content({ params }: PageProps<"/receipt/[id]">) {
  await io();
  const { id } = await params;
  const receipt = isUuid(id) ? await getReceipt(id) : null;
  if (!receipt) notFound();
  return <ReceiptView receipt={receipt} />;
}

export default function Page(props: PageProps<"/receipt/[id]">) {
  return (
    <Suspense fallback={<DocumentSkeleton />}>
      <Content {...props} />
    </Suspense>
  );
}
