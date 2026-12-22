import { redirect } from "next/navigation";
import { safeNext } from "@/lib/auth";
import { siteUrl, startGoogle } from "@/lib/google";

/** Кнопка «Войти через Google» ведёт сюда. */
export async function GET(request: Request) {
  const next = safeNext(new URL(request.url).searchParams.get("next"));
  // Google не принимает числовые адреса. При разработке на этом компьютере тот же сайт открыт и на localhost.
  const host = request.headers.get("host") ?? "";
  if (process.env.NODE_ENV === "development" && /^\d+(\.\d+){3}(:|$)/.test(host)) {
    redirect(`http://${host.replace(/^[\d.]+/, "localhost")}/api/auth/google?next=${next}`);
  }
  const target = await startGoogle(next).catch(async (error) => {
    console.error("Вход через Google не начат:", error);
    return siteUrl("/account?google=error");
  });
  redirect(target);
}
