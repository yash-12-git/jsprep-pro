// Spinner while this app page renders. Kept off the root so public pages
// can return a real 404 (a root loading boundary streams every response as 200).
export { default } from "@/components/ui/RouteLoading";
