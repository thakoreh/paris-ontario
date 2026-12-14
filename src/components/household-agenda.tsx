import type { HouseholdAction } from "@/data/household-actions";
import "./household-agenda.css";

export function HouseholdAgenda({
  actions,
}: {
  actions: readonly HouseholdAction[];
}) {
  return (
    <section aria-labelledby="household-agenda-heading">
      <h2 id="household-agenda-heading">Useful for your household</h2>
      <p>
        Official lookups, service changes and local support. These aren’t
        predictions for your address.
      </p>
      <ul className="household-agenda-grid">
        {actions.map((item) => (
          <li className="panel household-action" key={item.id}>
            <h3>{item.title}</h3>
            <p>{item.description}</p>
            <a className="brief-link" href={item.href}>{item.action}</a>
            <span className="household-action-source">
              {item.source} · Source reviewed{" "}
              <time dateTime={item.checkedAt}>{item.checkedAt}</time>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
