export const CardSkeleton = () => (
  <div aria-hidden="true">
    <div className="skeleton aspect-[3/4] rounded-2xl" />
    <div className="skeleton mt-3 h-5 w-3/4 rounded" />
    <div className="skeleton mt-2 h-4 w-1/3 rounded" />
  </div>
);
