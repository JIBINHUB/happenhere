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

/** Profile, Instagram style: round picture, three counts, name and bio, two buttons, tabs, a 3-across grid. */
export function ProfileSkeleton() {
  return (
    <div className="mx-auto max-w-[935px] px-4 pt-[calc(max(10px,env(safe-area-inset-top))+16px)] sm:px-6 md:pt-10" aria-busy="true" aria-label="Loading profile">
      <div className="flex items-center gap-5 sm:gap-10">
        <div className="bx-skel h-[86px] w-[86px] shrink-0 rounded-full sm:h-[150px] sm:w-[150px]" />
        <div className="grid flex-1 grid-cols-3 gap-2 text-center">
          {[0, 1, 2].map((i) => (
            <div key={i} className="flex flex-col items-center gap-1.5">
              <Bar className="h-5 w-8" />
              <Bar className="h-3 w-12" />
            </div>
          ))}
        </div>
      </div>
      <div className="mt-4 space-y-2">
        <Bar className="h-4 w-36" />
        <Bar className="h-3 w-[70%]" />
        <Bar className="h-3 w-[45%]" />
      </div>
      <div className="mt-4 grid grid-cols-2 gap-2">
        <div className="bx-skel h-9 rounded-[10px]" />
        <div className="bx-skel h-9 rounded-[10px]" />
      </div>
      <div className="mt-6 flex justify-around border-t border-white/10 pt-3">
        {[0, 1, 2, 3].map((i) => <div key={i} className="bx-skel h-6 w-6 rounded-[7px]" />)}
      </div>
      <div className="mt-3 grid grid-cols-3 gap-[3px] sm:gap-1">
        {Array.from({ length: 9 }, (_, i) => <div key={i} className="bx-skel aspect-[4/5]" style={{ animationDelay: `${i * 60}ms` }} />)}
      </div>
    </div>
  );
}

/** Dashboard: heading, a row of figure cards, then list rows. */
export function DashboardSkeleton({ bare }: { bare?: boolean }) {
  return (
    <div className={bare ? "" : "mx-auto max-w-[1100px] px-4 pt-[calc(max(10px,env(safe-area-inset-top))+16px)] sm:px-6 md:pt-10"} aria-busy="true" aria-label="Loading dashboard">
      {!bare && (
        <div className="space-y-2">
          <Bar className="h-3 w-28" />
          <Bar className="h-8 w-56 rounded-[10px]" />
          <div className="flex gap-2 pt-3">{[0, 1, 2, 3].map((i) => <div key={i} className="bx-skel h-9 w-20 rounded-full" />)}</div>
        </div>
      )}
      <div className={`${bare ? "" : "mt-8"} grid grid-cols-2 gap-3 md:grid-cols-4`}>
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="rounded-[20px] border border-white/[0.06] p-4">
            <Bar className="h-3 w-16" />
            <Bar className="mt-3 h-7 w-20 rounded-[8px]" />
          </div>
        ))}
      </div>
      <div className="mt-6 space-y-2.5">
        {[0, 1, 2, 3, 4].map((i) => (
          <div key={i} className="flex items-center gap-3 rounded-[18px] border border-white/[0.06] p-3">
            <div className="bx-skel h-12 w-12 shrink-0 rounded-[12px]" />
            <div className="flex-1 space-y-2"><Bar className="h-3.5 w-[55%]" /><Bar className="h-3 w-[35%]" /></div>
            <Bar className="h-6 w-14" />
          </div>
        ))}
      </div>
    </div>
  );
}

/** A few list rows, for smaller parts of a page that load on their own. */
export function RowsSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div className="space-y-2.5" aria-busy="true" aria-label="Loading">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex items-center gap-3 rounded-[18px] border border-white/[0.06] p-3">
          <div className="bx-skel h-10 w-10 shrink-0 rounded-full" />
          <div className="flex-1 space-y-2"><Bar className="h-3.5 w-[60%]" /><Bar className="h-3 w-[40%]" /></div>
        </div>
      ))}
    </div>
  );
}

/** The ticket pass while the tickets saved on this phone are read. */
export function PassSkeleton() {
  return (
    <div className="mx-auto max-w-[460px] px-4 pt-[calc(max(10px,env(safe-area-inset-top))+16px)]" aria-busy="true" aria-label="Loading ticket">
      <div className="flex items-center justify-between"><div className="bx-skel h-12 w-12 rounded-full" /><Bar className="h-4 w-20" /><div className="bx-skel h-12 w-12 rounded-full" /></div>
      <Bar className="mt-6 h-8 w-44 rounded-[10px]" />
      <div className="mt-6 rounded-[22px] border border-white/[0.06] p-2.5">
        <div className="bx-skel aspect-[16/10] rounded-[18px]" />
        <div className="grid grid-cols-3 gap-3 p-3.5">{Array.from({ length: 6 }, (_, i) => <div key={i} className="space-y-1.5"><Bar className="h-2.5 w-10" /><Bar className="h-4 w-16" /></div>)}</div>
        <div className="flex items-center gap-4 border-t border-dashed border-white/10 p-3.5"><div className="bx-skel h-[108px] w-[108px] rounded-[12px]" /><div className="flex-1 space-y-2"><Bar className="h-4 w-32" /><Bar className="h-3 w-40" /></div></div>
      </div>
    </div>
  );
}
