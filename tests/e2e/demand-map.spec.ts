import { expect, test } from "@playwright/test";
import { AxeBuilder } from "@axe-core/playwright";
import { expectNoHorizontalOverflow } from "./resident-fixtures";
const url = "/community/demand-map";
const endpoint = "**/api/demand-map";
const snapshot = (voted = false) => ({
  voted,
  areas: ["town","north-paris","west-paris","downtown","east-paris","south-paris"].map(area => ({
    area, participants: area === "town" ? 15 : area === "downtown" ? 5 : null,
    priorities: area === "town" || area === "downtown" ? [{category:"health",lower:5}] : [],
  })),
});

test("resident can submit a single ballot and explore thresholded results", async ({page}, testInfo) => {
  let voted = false;
  const ballots: unknown[] = [];
  await page.route(endpoint, async route => {
    if (route.request().method() === "POST") {
      ballots.push(route.request().postDataJSON());
      voted=true;
      await route.fulfill({status:201,json:{status:"accepted"}});
    } else await route.fulfill({json:{accepting:true,snapshot:snapshot(voted)}});
  });
  await page.goto("/community");
  await page.getByRole("link",{name:"Have your say",exact:true}).click();
  await expect(page).toHaveURL(new RegExp(url+"$"));
  await expect(page.getByRole("heading",{name:"What does Paris need?"})).toBeVisible();
  await expect(page.getByRole("button",{name:"Submit priorities"})).toBeDisabled();
  await page.getByLabel("Which part of Paris should they serve?").selectOption("downtown");
  await page.getByRole("checkbox",{name:"Health care & pharmacies"}).check();
  await page.getByRole("checkbox",{name:"Restaurants & cafés"}).check();
  await page.getByRole("checkbox",{name:"Shopping & local retail"}).check();
  await expect(page.getByRole("checkbox",{name:"Childcare & family services"})).toBeDisabled();
  await page.getByRole("checkbox",{name:"Shopping & local retail"}).uncheck();
  await expect(page.getByRole("checkbox",{name:"Childcare & family services"})).toBeEnabled();
  await expectNoHorizontalOverflow(page);
  const assessment = await new AxeBuilder({page}).withTags(["wcag2a","wcag2aa","wcag21a","wcag21aa"]).analyze();
  expect(assessment.violations).toEqual([]);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({path:testInfo.outputPath("demand-map-before.png"),fullPage:true});
  await page.getByRole("button",{name:"Submit priorities"}).click();
  await expect(page.getByRole("status").filter({hasText:"Thanks for sharing your priorities."})).toBeVisible();
  await expect(page.getByRole("heading",{name:"Downtown priorities"})).toBeVisible();
  expect(ballots).toEqual([{area:"downtown",categories:["health","dining"]}]);
  await expect(page.getByText("5–9 votes",{exact:true})).toBeVisible();
  await page.getByRole("button",{name:/North Paris/}).click();
  await expect(page.getByText("Not enough responses yet",{exact:true})).toBeVisible();
  await page.reload();
  await expect(page.getByText("You've already voted from this browser.",{exact:true})).toBeVisible();
  await expect(page.getByRole("button",{name:"Submit priorities"})).toHaveCount(0);
  await expectNoHorizontalOverflow(page);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({path:testInfo.outputPath("demand-map-after.png"),fullPage:true});
});

test("outages, rejected submissions and closed survey have safe recoverable states", async ({page}) => {
  let ready = false;
  let failed = true;
  await page.route(endpoint, async route => {
    if (route.request().method()==="POST") {
      await route.fulfill({status:503,json:{error:"The demand map is temporarily unavailable."}});
    } else if (failed) await route.fulfill({status:503,json:{error:"Unavailable"}});
    else await route.fulfill({json:ready ? {accepting:true,snapshot:snapshot()} : {accepting:false}});
  });
  await page.goto(url);
  await expect(page.getByText("We couldn’t load the survey or latest results. Please try again.")).toBeVisible();
  failed=false;
  ready=true;
  await page.getByRole("button",{name:"Try again"}).click();
  await page.getByLabel("Which part of Paris should they serve?").selectOption("all-paris");
  await page.getByRole("checkbox",{name:"Restaurants & cafés"}).check();
  await page.getByRole("button",{name:"Submit priorities"}).click();
  await expect(page.getByRole("main").getByRole("alert")).toHaveText("The demand map is temporarily unavailable.");
  await expect(page.getByRole("checkbox",{name:"Restaurants & cafés"})).toBeChecked();
  await expect(page.getByRole("button",{name:"Submit priorities"})).toBeEnabled();
  ready=false;
  await page.reload();
  await expect(page.getByRole("status")).toHaveText("Voting is currently closed.");
  await expect(page.getByRole("main").locator("form")).toHaveCount(0);
});
