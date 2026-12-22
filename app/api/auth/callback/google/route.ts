import { redirect } from "next/navigation";
import { enterWithGoogle, safeNext } from "@/lib/auth";
import { finishGoogle } from "@/lib/google";

/** Сюда Google возвращает посетителя после выбора аккаунта. */
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  // Посетитель передумал: это не ошибка.
  if (params.get("error") === "access_denied") redirect("/account");
  let target = "/account?google=error";
  try {
    const { profile, next } = await finishGoogle(params);
    if (await enterWithGoogle(profile)) target = safeNext(next);
  } catch (error) {
    console.error("Вход через Google не выполнен:", error);
  }
  redirect(target);
}
