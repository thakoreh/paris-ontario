import { CommunitySubmissionForm } from "@/components/community-submission-form";
import { privateRouteMetadata } from "@/lib/seo";

export const metadata = privateRouteMetadata("Suggest a correction");

export default function SuggestCorrectionPage() {
  return <CommunitySubmissionForm correction />;
}
