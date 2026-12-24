/**
 * Backwards-compatible exports for the shared loading skeleton toolkit.
 * New route files should import from `@/components/loading/...`.
 */
export { Skeleton, SkeletonGroup } from "./loading/skeleton";
export {
  PageSkeleton,
  ListingSkeleton,
  PlannerSkeleton,
} from "./loading/route-skeletons";
