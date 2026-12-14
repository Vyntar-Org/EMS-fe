import { lazy } from 'react';

import { getPagePath, pageComponentMap } from './pageMapping.jsx';

// Components are necessarily a frontend concern. Navigation metadata is not:
// names, hierarchy, availability and pages all come from the Apps API.
const SUB_APP_PAGE_COMPONENTS = {
	AHU: {
		MACHINE_LIST: lazy(() => import('../pages/AHU/MachineList')),
		LOGS: lazy(() => import('../pages/AHU/Logs')),
		ANALYTICS: lazy(() => import('../pages/AHU/Analytics')),
	},
};

export const getSubApps = (application) => application?.sub_applications || [];

export const getSubApp = (application, subAppCode) =>
	getSubApps(application).find(
		(subApp) => subApp.code === subAppCode?.toUpperCase()
	);

export const getSubAppPageComponent = (subAppCode, pageCode) =>
	SUB_APP_PAGE_COMPONENTS[subAppCode?.toUpperCase()]?.[pageCode?.toUpperCase()];

export const getSubAppPagePath = (appCode, subAppCode, pageCode) =>
	`/${appCode.toLowerCase()}/${subAppCode.toLowerCase()}/${pageCode.toLowerCase()}`;

// A sub-app page is only reachable when the API grants it AND the frontend
// has a screen for it. The API may grant pages that are not built yet (e.g.
// AHU DASHBOARD/REPORTS); linking to those would only land on /unauthorized.
export const hasSubAppPageComponent = (subApp, pageCode) =>
	subApp?.is_application_root
		? Boolean(pageComponentMap[pageCode])
		: Boolean(getSubAppPageComponent(subApp?.code, pageCode));

export const getNavigableSubAppPages = (subApp) =>
	(subApp?.pages || []).filter((pageCode) =>
		hasSubAppPageComponent(subApp, pageCode)
	);

// Preferred page first (e.g. /auth/me `landing.page`), then the API's
// default landing page, then the first page the frontend can render.
const pickPage = (pages, isRenderable, ...preferred) =>
	preferred.find(
		(pageCode) => pageCode && pages.includes(pageCode) && isRenderable(pageCode)
	) ||
	pages.find(isRenderable) ||
	null;

export const getSubAppLandingPath = (appCode, subApp, preferredPage) => {
	const page = pickPage(
		subApp?.pages || [],
		(pageCode) => hasSubAppPageComponent(subApp, pageCode),
		preferredPage?.toUpperCase(),
		subApp?.default_landing_page?.toUpperCase()
	);
	if (!page) {
		return null;
	}
	return subApp.is_application_root
		? getPagePath(page, appCode)
		: getSubAppPagePath(appCode, subApp.code, page);
};

/**
 * Where to send the user for an application. A parent with no renderable
 * pages of its own (e.g. HVAC, whose pages all live under its sub-apps)
 * lands on a sub-app instead. `landing` is /auth/me's `{ application, page }`,
 * whose `application` may name a sub-app (e.g. "AHU") rather than an app.
 * Returns null when nothing in the app can be rendered.
 */
export const getApplicationLandingPath = (application, landing) => {
	if (!application?.code) {
		return null;
	}
	const landingAppCode = landing?.application?.toUpperCase();
	const landingPage = landing?.page?.toUpperCase();

	const ownPage = pickPage(
		application.pages || [],
		(pageCode) => Boolean(pageComponentMap[pageCode]),
		landingAppCode === application.code ? landingPage : null,
		application.default_landing_page?.toUpperCase()
	);
	if (ownPage) {
		return getPagePath(ownPage, application.code);
	}

	const subApps = getSubApps(application);
	const ordered = [
		...subApps.filter((subApp) => subApp.code === landingAppCode),
		...subApps.filter((subApp) => subApp.code !== landingAppCode),
	];
	for (const subApp of ordered) {
		const path = getSubAppLandingPath(
			application.code,
			subApp,
			subApp.code === landingAppCode ? landingPage : null
		);
		if (path) {
			return path;
		}
	}
	return null;
};

// The app that owns /auth/me's landing target, whether it names an app or
// one of an app's sub-apps.
export const findLandingApplication = (applications = [], landing) => {
	const code = landing?.application?.toUpperCase();
	if (!code) {
		return null;
	}
	return (
		applications.find((app) => app.code === code) ||
		applications.find((app) => Boolean(getSubApp(app, code))) ||
		null
	);
};

export const getSubAppRouteContext = (pathname, applications = []) => {
	const segments = pathname.split('/').filter(Boolean);
	if (segments.length !== 3) {
		return null;
	}

	const [appCode, subAppCode, pageCode] = segments.map((part) =>
		part.toUpperCase()
	);
	const application = applications.find((app) => app.code === appCode);
	const subApp = getSubApp(application, subAppCode);

	return subApp?.pages.includes(pageCode)
		? { appCode, subAppCode, pageCode, application, subApp }
		: null;
};
