import Link from "next/link";
import { ExplorePage } from "@/components/explore-page";
import { publicRouteMetadata } from "@/lib/seo";
export const metadata = publicRouteMetadata({
  title: "Explore Paris, Ontario: trails, river, downtown and places to eat",
  description:
    "Explore Paris, Ontario: the Cambridge to Paris Rail Trail, Grand River access, Penman's Dam, downtown shops and restaurants, and the local notice map.",
  path: "/explore",
});
export default function Page() {
  return (
    <>
      <ExplorePage />
      <div className="page-wrap">
        <Link className="button outline" href="/paris-ontario">
          Paris resource guide
        </Link>
      </div>
    </>
  );
}
