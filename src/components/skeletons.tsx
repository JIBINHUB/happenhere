/** Loading screens shown the instant a page is opened, while its data arrives (shimmering placeholders). */

const Bar = ({ className = "" }: { className?: string }) => <div className={`bx-skel rounded-full ${className}`} />;

export function EventSkeleton() {
  return (
    <div className="mx-auto max-w-[1240px] lg:grid lg:grid-cols-2 lg:gap-12 lg:px-8 lg:pt-8" aria-busy="true" aria-label="Loading event">
      <div className="pt-[calc(max(10px,env(safe-area-inset-top))+46px)] lg:pt-[56px]">
        <div className="bx-skel aspect-[4/5] w-full lg:rounded-[24px]" />
      </div>
      <div className="mt-5 space-y-3 px-5 lg:mt-14 lg:px-0">
        <div className="flex gap-2"><Bar className="h-6 w-20 rounded-md" /><Bar className="h-6 w-24 rounded-md" /></div>
        <Bar className="h-8 w-[85%] rounded-[10px]" />
        <Bar className="h-8 w-[60%] rounded-[10px]" />
        <Bar className="h-4 w-40" />
        <div className="space-y-2 pt-4">
          {[0, 1, 2].map((i) => <div key={i} className="bx-skel h-14 rounded-[16px]" />)}
        </div>
      </div>
    </div>
  );
}

export function SeatsSkeleton() {
  return (
    <div className="mx-auto min-h-dvh max-w-[1100px]" aria-busy="true" aria-label="Loading seats">
      <div className="flex items-center gap-3 border-b border-hair px-4 py-3">
        <div className="bx-skel h-10 w-10 rounded-full" />
        <div className="flex-1 space-y-2"><Bar className="h-4 w-56" /><Bar className="h-3 w-40" /></div>
      </div>
      <div className="flex gap-2 px-4 py-3">{[0, 1, 2].map((i) => <div key={i} className="bx-skel h-[66px] w-[60px] rounded-[22px]" />)}</div>
      <div className="mx-auto mt-8 max-w-[640px] px-6">
        <div className="bx-skel mx-auto h-16 w-[90%] rounded-b-[50%] rounded-t-[10px]" />
        <div className="mt-10 space-y-2.5">
          {Array.from({ length: 8 }, (_, r) => (
            <div key={r} className="flex justify-center gap-2">
              {Array.from({ length: 12 }, (_, c) => <div key={c} className="bx-skel h-6 w-6 rounded-[7px]" style={{ animationDelay: `${(r + c) * 40}ms` }} />)}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function PageSkeleton() {
  return (
    <div className="mx-auto max-w-[1100px] px-5 pt-8" aria-busy="true" aria-label="Loading">
      <div className="flex items-center gap-4">
        <div className="bx-skel h-20 w-20 rounded-full" />
        <div className="flex-1 space-y-2"><Bar className="h-7 w-[60%] rounded-[10px]" /><Bar className="h-4 w-40" /></div>
      </div>
      <div className="mt-8 grid grid-cols-2 gap-3 md:grid-cols-4">
        {Array.from({ length: 8 }, (_, i) => <div key={i} className="bx-skel aspect-[3/4] rounded-[22px]" />)}
      </div>
    </div>
  );
}
