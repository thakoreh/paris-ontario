import { loadRoadworks } from "@/lib/load-roadworks";
import { liveRoadNoticeDisplays, roadNoticeDisplay, roadNoticeId } from "@/lib/resident-road-notices";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import {
  publicData,
  noticeBySlug,
  noticeBySlugArchived,
  deadlineById,
  deadlineByIdArchived,
} from "@/lib/repository";
import { privateRouteMetadata, publicRouteMetadata } from "@/lib/seo";
import { Feed } from "@/components/feed";
import { StormPage, SourcesPage, AboutPage, LostPetGuide } from "@/components/public-pages";
import { TrustPage } from "@/components/trust-pages";
import { NoticeDetail, DeadlinesPage } from "@/components/detail";
import {
  AuthForm,
  AccountGate,
  LocationsPage,
  LocationForm,
  SettingsPage,
} from "@/components/account";
import { AlertsPage } from "@/components/alerts-page";
import { MyArea } from "@/components/my-area";
import { CommunitySubmissionForm, EventSubmissionForm, SubmissionReviewQueue } from "@/components/community-submission-form";
import { Admin } from "@/components/admin";
import { ParisOntarioResourceHub } from "@/components/resource-hub";
export const dynamic = "force-dynamic";

function isKnownContentRoute(path: string[]) {
  const route = path.join("/");
  return (
    [
      "",
      "today",
      "storm",
      "deadlines",
      "map",
      "events",
      "paris-ontario",
      "lost-pet",
      "sources",
      "about",
      "editorial-policy",
      "privacy",
      "terms",
      "contact",
      "disclaimer",
      "_not-found",
      "app",
      "app/feed",
      "app/map",
      "app/saved",
      "app/deadlines",
      "onboarding",
      "app/area",
    ].includes(route) ||
    ((path[0] === "notice" || path[0] === "deadline") && path.length === 2)
  );
}
export async function generateMetadata({
  params,
}: {
  params: Promise<{ path?: string[] }>;
}): Promise<Metadata> {
  const { path = [] } = await params;
  const route = path.join("/");
  const privateRoute = [
    "app",
    "admin",
    "login",
    "forgot-password",
    "reset-password",
    "onboarding",
    "share-update",
    "submit-event",
  ].includes(path[0]);
  if (route === "_not-found") return privateRouteMetadata("Update not found");
  if (privateRoute) return privateRouteMetadata("Your Paris Pulse");

  const homepage = route === "" || route === "today";
  let title: string | undefined;
  let description: string | undefined;
  const canonical = homepage ? "/" : route === "disclaimer" ? "/privacy" : route === "map" ? "/explore" : `/${route}`;
  let type: "website" | "article" = "website";

  if (homepage) {
    title = "Paris Pulse: Paris, Ontario events, things to do, news and local updates";
    description =
      "Paris, Ontario on one page: events and things to do, Penman's Dam and downtown dining for visitors, plus source-linked local news, road closures, power outage updates and deadlines for residents.";
  } else if (path[0] === "notice" && path.length === 2) {
    const notice =
      (await noticeBySlug(path[1])) || (await noticeBySlugArchived(path[1]));
    if (!notice) return privateRouteMetadata("Update not found");
    title = notice.title;
    description = notice.summary;
    type = "article";
  } else if (path[0] === "deadline" && path.length === 2) {
    const deadline =
      (await deadlineById(path[1])) || (await deadlineByIdArchived(path[1]));
    if (!deadline) return privateRouteMetadata("Deadline not found");
    title = deadline.title;
    description = deadline.description;
    type = "article";
  } else {
    const pageMetadata: Record<string, { title: string; description: string }> = {
      storm: {
        title: "Storm & disruption",
        description:
          "Verified storm, outage and disruption information for Paris, Ontario, with links to original sources.",
      },
      deadlines: {
        title: "Upcoming deadlines",
        description:
          "Verified public consultations, registrations and other upcoming deadlines for Paris, Ontario.",
      },
      events: {
        title: "Paris Ontario events",
        description:
          "Local events and community activities in Paris, Ontario, linked to their original sources.",
      },
      "paris-ontario": {
        title: "Paris, Ontario resource guide",
        description:
          "Source-linked guides for parks, getting around, family activities and essential services in Paris, Ontario.",
      },
      "lost-pet": {
        title: "Lost or found a pet in Paris, Ontario",
        description:
          "The step-by-step for a lost or found pet in Paris and the County of Brant: Hillside Kennels, the Brant County SPCA, and where neighbours post sightings.",
      },
      map: {
        title: "Local notice map",
        description:
          "Explore verified local notices and their affected areas around Paris, Ontario.",
      },
      sources: {
        title: "Our sources",
        description:
          "Named sources, review status and source transparency for Paris Pulse.",
      },
      about: {
        title: "About Paris Pulse",
        description:
          "Learn how Paris Pulse shares source-linked local information for Paris, Ontario.",
      },
      "editorial-policy": {
        title: "Editorial policy",
        description:
          "How Paris Pulse verifies, corrects and expires local information for Paris, Ontario.",
      },
      privacy: {
        title: "Privacy",
        description:
          "How Paris Pulse handles information and keeps saved locations private.",
      },
      terms: {
        title: "Terms of use",
        description:
          "Terms for using Paris Pulse local updates, guides and source links.",
      },
      contact: {
        title: "Contact and corrections",
        description:
          "Contact Paris Pulse about corrections, sources and local information.",
      },
      disclaimer: {
        title: "Privacy",
        description:
          "How Paris Pulse handles information and keeps saved locations private.",
      },
    };
    const current = pageMetadata[path[0]];
    title = current?.title;
    description = current?.description;
  }

  if (!title || !description) return privateRouteMetadata("Page not found");
  return publicRouteMetadata({ title, description, path: canonical, type });
}
export default async function Page({
  params,
}: {
  params: Promise<{ path?: string[] }>;
}) {
  const { path = [] } = await params;
  const route = path.join("/");
  if (["login", "forgot-password", "reset-password"].includes(route))
    return <AuthForm mode={route} />;
  if (route === "share-update") return <CommunitySubmissionForm />;
  if (route === "submit-event") return <EventSubmissionForm />;
  if (route === "admin/submissions") return <SubmissionReviewQueue />;
  if (route === "_not-found")
    return (
      <div className="page-wrap">
        <h1>This update isn’t here.</h1>
        <p>It may have moved or may not be published yet.</p>
      </div>
    );
  if (route === "about" || route === "disclaimer")
    return <AboutPage privacy={route === "disclaimer"} />;
  if (["editorial-policy", "privacy", "terms", "contact"].includes(route))
    return <TrustPage kind={route as "editorial-policy" | "privacy" | "terms" | "contact"} />;
  if (
    path[0] === "admin" &&
    path.length <= 2 &&
    (!path[1] ||
      ["notices", "deadlines", "sources", "review", "ingestion"].includes(
        path[1],
      ))
  )
    return <Admin section={path[1] || "overview"} />;
  if (route === "app/locations")
    return (
      <AccountGate>
        <LocationsPage />
      </AccountGate>
    );
  if (route === "app/locations/new")
    return (
      <AccountGate>
        <div className="page-wrap narrow">
          <h1>Add a place</h1>
          <div className="panel">
            <LocationForm />
          </div>
        </div>
      </AccountGate>
    );
  if (route === "app/alerts") return <AlertsPage />;
  if (route === "app/settings")
    return (
      <AccountGate>
        <SettingsPage />
      </AccountGate>
    );
  if (!isKnownContentRoute(path)) notFound();
  if (route === "onboarding" || route === "app/area") {
    const [data, roads] = await Promise.all([publicData(), loadRoadworks()]);
    return <AccountGate><MyArea notices={liveRoadNoticeDisplays(data.notices, roads)} unavailable={!!data.error} /></AccountGate>;
  }

  if (route === "paris-ontario") return <ParisOntarioResourceHub />;
  if (route === "lost-pet") return <LostPetGuide />;
  if (path[0] === "notice" && path.length === 2) {
    const notice = await noticeBySlug(path[1]);
    const archived = notice ? null : await noticeBySlugArchived(path[1]);
    const found = notice || archived;
    if (!found) notFound();
    const [data, roads] = await Promise.all([
      publicData(), roadNoticeId(found) ? loadRoadworks() : Promise.resolve(null),
    ]);
    const detail = (
      <NoticeDetail
        notice={roadNoticeDisplay(found, roads)}
        source={data.sources.find((s) => s.id === found.source_id)}
      />
    );
    if (!archived) return detail;
    return (
      <>
        <div className="archive-banner" role="note">
          Archived notice: the original listing is no longer current.
        </div>
        {detail}
      </>
    );
  }
  if (path[0] === "deadline" && path.length === 2) {
    const deadline = await deadlineById(path[1]);
    const archived = deadline ? null : await deadlineByIdArchived(path[1]);
    const found = deadline || archived;
    if (!found) notFound();
    const detail = <DeadlinesPage deadlines={[found]} detail />;
    if (!archived) return detail;
    return (
      <>
        <div className="archive-banner" role="note">
          Archived: this deadline has passed.
        </div>
        {detail}
      </>
    );
  }
  const [data, roads] = await Promise.all([publicData(), route === "app/map" ? loadRoadworks() : Promise.resolve(null)]);
  if (data.error)
    return (
      <div className="page-wrap">
        <h1>We couldn’t load local updates.</h1>
        <p>
          Please try again shortly. Original source links remain available at
          the County of Brant website.
        </p>
      </div>
    );
  if (route === "storm") return <StormPage {...data} />;
  if (route === "sources") return <SourcesPage sources={data.sources} demo={data.demo || !process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY} />;
  if (route === "deadlines" || route === "app/deadlines") {
    const content = (
      <DeadlinesPage
        deadlines={data.deadlines}
        personal={route.startsWith("app")}
      />
    );
    return route.startsWith("app") ? (
      <AccountGate>{content}</AccountGate>
    ) : (
      content
    );
  }
  const modes: Record<string, string> = {
    "": "home",
    today: "home",
    map: "map",
    events: "events",
    app: "app",
    "app/feed": "feed",
    "app/map": "personal-map",
    "app/saved": "saved",
  };
  const feed = <Feed {...data} notices={liveRoadNoticeDisplays(data.notices, roads)} mode={modes[route]} />;
  return path[0] === "app" ? <AccountGate>{feed}</AccountGate> : feed;
}
