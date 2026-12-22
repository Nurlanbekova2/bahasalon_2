/** Заглушки на время загрузки: повторяют раскладку страницы, чтобы после загрузки ничего не прыгало. */

const block = "rounded-lg bg-card";

/** Заголовок, абзац и карточка с полями формы: вход, продажа авто, оплата. */
export function FormSkeleton({ fields = 4 }: { fields?: number }) {
  return (
    <div aria-hidden className="wrap flex animate-pulse justify-center py-12 lg:py-20 motion-reduce:animate-none">
      <div className="w-full max-w-2xl">
        <div className={`h-10 w-2/3 ${block}`} />
        <div className={`mt-5 h-5 w-full ${block}`} />
        <div className={`mt-2 h-5 w-4/5 ${block}`} />
        <div className="mt-8 grid gap-4 rounded-xl border border-line p-5 sm:grid-cols-2 sm:p-7">
          {Array.from({ length: fields }, (_, index) => (
            <div key={index} className="h-14 rounded-lg bg-raised" />
          ))}
          <div className="h-12 rounded-lg bg-raised sm:col-span-2" />
        </div>
      </div>
    </div>
  );
}

/** Чек или карточка документа по центру. */
export function DocumentSkeleton() {
  return (
    <div aria-hidden className="wrap flex animate-pulse justify-center py-12 lg:py-20 motion-reduce:animate-none">
      <div className="grid w-full max-w-lg gap-4 rounded-xl bg-card p-6 sm:p-8">
        <div className="h-8 w-1/2 rounded-lg bg-raised" />
        {Array.from({ length: 6 }, (_, index) => (
          <div key={index} className="flex justify-between gap-6">
            <div className="h-5 w-1/3 rounded bg-raised" />
            <div className="h-5 w-1/4 rounded bg-raised" />
          </div>
        ))}
        <div className="mt-2 h-12 rounded-lg bg-raised" />
      </div>
    </div>
  );
}

/** Панель администратора: боковое меню, заголовок и строки списка. */
export function AdminSkeleton() {
  return (
    <div aria-hidden className="flex min-h-dvh animate-pulse motion-reduce:animate-none">
      <div className="hidden w-64 shrink-0 border-r border-line p-5 lg:grid lg:content-start lg:gap-3">
        {Array.from({ length: 7 }, (_, index) => (
          <div key={index} className={`h-10 ${block}`} />
        ))}
      </div>
      <div className="flex-1 p-5 sm:p-8">
        <div className={`h-9 w-56 ${block}`} />
        <div className="mt-8 grid gap-3">
          {Array.from({ length: 5 }, (_, index) => (
            <div key={index} className="h-20 rounded-xl bg-card" />
          ))}
        </div>
      </div>
    </div>
  );
}
