/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useEffect, useState } from 'react';

import { findLandingApplication } from '../helpers/subApps.jsx';
import { isAdminUser } from '../helpers/userRole';

import { useAuth } from './AuthContext';

const ApplicationContext = createContext();

// Water admins manage their dashboard's KPI cards on the Settings page, but
// /auth/me can't grant a Settings page yet: its PAGE_MAP has no settings
// flag. So the page is added here for ADMINs, the only role the KPI-card API
// accepts. If the API starts sending SETTINGS itself, its value is used as-is.
const APPS_WITH_ADMIN_SETTINGS = ['WATER'];

const withAdminSettingsPage = (app, user) =>
	APPS_WITH_ADMIN_SETTINGS.includes(app.code) &&
	isAdminUser(user) &&
	!app.pages.includes('SETTINGS')
		? { ...app, pages: [...app.pages, 'SETTINGS'] }
		: app;

const WEATHER_STATION_APP_CODE = 'WEATHER_STATION';
const WEATHER_STATION_APPLICATION = Object.freeze({
	code: WEATHER_STATION_APP_CODE,
	name: 'Weather Station',
	pages: ['DASHBOARD', 'MACHINE_LIST', 'REPORTS', 'LOGS', 'ANALYTICS'],
	default_landing_page: 'DASHBOARD',
	uses_shared_common_data: false,
});

// This is the same shape as applications returned by /auth/me. When the API
// starts returning Weather Station, the API record wins and no screen or route
// implementation needs to change.
const registerWeatherStation = (applications = []) => {
	const hasApiRegistration = applications.some(
		(application) => application.code === WEATHER_STATION_APP_CODE
	);

	return hasApiRegistration
		? applications.map((application) =>
				application.code === WEATHER_STATION_APP_CODE
					? { ...application, uses_shared_common_data: false }
					: application
		  )
		: [...applications, { ...WEATHER_STATION_APPLICATION }];
};

const normalizePages = (pages) =>
	Array.isArray(pages)
		? pages.map((page) =>
				typeof page === 'string' ? page.toUpperCase() : page
		  )
		: [];

const normalizeApplication = (app) => {
	const pages = normalizePages(app.pages);
	const normalizedApp = {
		...app,
		code: app.code?.toUpperCase(),
		pages,
		sub_applications: Array.isArray(app.sub_applications)
			? app.sub_applications.map((subApp) => ({
					...subApp,
					code: subApp.code?.toUpperCase(),
					pages: normalizePages(subApp.pages),
			  }))
			: [],
	};

	// Temporary static navigation fixture for testing the three-level HVAC UI.
	// Solar keeps its existing parent routes; AHU keeps its nested routes.
	if (app.code?.toUpperCase() === 'SOLAR') {
		return {
			...normalizedApp,
			name: 'HVAC',
			sub_applications: [
				{
					code: 'SOLAR',
					name: 'Solar',
					pages,
					default_landing_page: app.default_landing_page,
					is_application_root: true,
				},
				// {
				// 	code: 'AHU',
				// 	name: 'AHU',
				// 	pages: SOLAR_TEST_SUB_APP_PAGES,
				// 	default_landing_page: 'MACHINE_LIST',
				// },
			],
		};
	}

	return normalizedApp;
};

// A hard refresh re-derives `selectedApp` from scratch every time — without
// this, it always fell back to the API's default landing app, silently
// bouncing the user off whatever page (and app) they were actually on back
// to their default app's dashboard. Reading the app code straight out of
// the URL (routes are always `/<appCode>/<page>`) keeps them exactly where
// they were.
const getAppCodeFromLocation = (appData) => {
	const segment = window.location.pathname.split('/').filter(Boolean)[0];
	if (!segment) {
		return null;
	}
	const match = appData.find(
		(app) => app.code?.toLowerCase() === segment.toLowerCase()
	);
	return match?.code || null;
};

export const ApplicationProvider = ({ children }) => {
	const { user, loading: authLoading } = useAuth();
	const [applications, setApplications] = useState([]);
	const [selectedApp, setSelectedApp] = useState(null);
	const [appLoading, setAppLoading] = useState(true);
	// The user whose applications are currently loaded. Right after login,
	// `user` changes one render before the effect below runs, so `appLoading`
	// is still false while `applications` is still empty. Routing in that
	// render found no app and redirected away (to /unauthorized). Comparing
	// users makes that render count as loading.
	const [loadedUser, setLoadedUser] = useState(null);
	const [appError, setAppError] = useState(null);

	// Fetch applications from /me endpoint
	useEffect(() => {
		// AuthContext hasn't finished checking storage for a logged-in
		// session yet — `user` being null right *now* means "not known yet",
		// not "definitely logged out". Treating it as the latter here was
		// the actual root cause of refresh bouncing to a 403: this effect
		// always fires once on mount with `user` still at its initial
		// `null` value (regardless of whether a session exists), so it set
		// `appLoading` to false with an empty `applications` array for one
		// render — long enough for ProtectedRoute to see no matching app
		// and redirect to /unauthorized, via `replace`, before the real,
		// already-authenticated user's applications ever loaded. Waiting
		// for `authLoading` to resolve first means `user` is guaranteed to
		// be in its final state (real user or genuinely null) before this
		// effect ever acts on it.
		if (authLoading) {
			return;
		}

		const fetchApplications = async () => {
			if (!user) {
				setApplications([]);
				setSelectedApp(null);
				setAppError(null);
				setAppLoading(false);
				setLoadedUser(null);
				return;
			}

			try {
				// const response = await api.get("/auth/me/");

				// let appData =
				//   response.data?.applications || response.applications || [];
				let appData = user?.applications || [];

				// Ensure pages is always an array and normalize page codes
				appData = appData.map((app) =>
					withAdminSettingsPage(
						{
							...app,
							code: app.code?.toUpperCase(),
							pages: Array.isArray(app.pages)
								? app.pages.map((p) =>
										typeof p === 'string' ? p.toUpperCase() : p
								  )
								: [],
						},
						user
					)
				);

				if (Array.isArray(appData) && appData.length > 0) {
					setApplications(appData);
					// Preserve existing selected app when possible, otherwise prefer
					// the app the current URL is actually pointing at, and only fall
					// back to the API's default landing app when neither is known
					// (e.g. landing on `/`).
					// /auth/me `landing.application` may name a sub-app (e.g.
					// "AHU"), so resolve it to the app that owns it.
					const defaultApp =
						findLandingApplication(appData, user?.landing) ||
						appData.find((app) => app.default_landing_page) ||
						appData[0];
					const urlAppCode = getAppCodeFromLocation(appData);
					setSelectedApp(
						(prevApp) => prevApp || urlAppCode || defaultApp?.code || null
					);
				} else {
					setApplications([]);
				}
				setAppError(null);
			} catch (error) {
				setAppError(error.message || 'Failed to load applications');
			} finally {
				setAppLoading(false);
				setLoadedUser(user);
			}
		};

		fetchApplications();
	}, [user, authLoading]);

	const switchApp = (appCode) => {
		const app = applications.find((a) => a.code === appCode);
		if (app) {
			setSelectedApp(appCode);
		}
	};

	const getCurrentApp = () => {
		return applications.find((a) => a.code === selectedApp);
	};

	return (
		<ApplicationContext.Provider
			value={{
				applications,
				selectedApp,
				appLoading: appLoading || Boolean(user && loadedUser !== user),
				appError,
				switchApp,
				getCurrentApp,
			}}
		>
			{children}
		</ApplicationContext.Provider>
	);
};

export const useApplications = () => {
	const context = useContext(ApplicationContext);
	if (!context) {
		throw new Error('useApplications must be used within ApplicationProvider');
	}
	return context;
};
