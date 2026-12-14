import { test, expect } from '@playwright/test';
test('address selection previews the suggested coordinates and requires pin confirmation', async ({page}) => {
 // Keep CI independent of the external geocoder. Opt into a live query
 // using this public street only when explicitly verifying provider access.
 if (process.env.PLAYWRIGHT_LIVE_PHOTON !== '1') {
  await page.route('**/api/address?q=*', (route) => route.fulfill({
   status: 200,
   contentType: 'application/json',
   body: JSON.stringify({ suggestions: [{
    id: 'test-fixture-1',
    label: 'Test fixture: Grand River Street North, Paris, ON',
    address: 'Grand River Street North, Paris, ON',
    postalCode: '',
    latitude: 43.1939,
    longitude: -80.3846,
   }] }),
  }));
 }
 await page.goto('/app/locations/new');
 const responsePromise=page.waitForResponse(r=>r.url().includes('/api/address?q=') && r.status()===200);
 await page.getByRole('textbox',{name:'Search address, street or landmark'}).fill('Grand River Street');
 const response=await responsePromise;
 const {suggestions}=await response.json();
 expect(suggestions.length).toBeGreaterThan(0);
 await page.getByRole('listbox',{name:'Address suggestions'}).getByRole('option').first().click();
 await expect(page.getByLabel('Latitude',{exact:true})).toHaveValue(String(suggestions[0].latitude));
 await expect(page.getByLabel('Longitude',{exact:true})).toHaveValue(String(suggestions[0].longitude));
 await expect(page.getByRole('region',{name:'Choose a location on the map'}).locator('.leaflet-overlay-pane path.leaflet-interactive')).toHaveCount(1);
 await expect(page.getByRole('checkbox',{name:'I’ve checked this map location.'})).not.toBeChecked();
 await expect(page.getByText('Typed searches are sent through Paris Pulse to Photon', { exact: false })).toBeVisible();
});
