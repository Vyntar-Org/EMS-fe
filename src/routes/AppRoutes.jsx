import { LinearProgress } from '@mui/material';
import { lazy, Suspense, useEffect, useMemo } from 'react';
import { Routes, Route, Navigate, Outlet, useParams } from 'react-router-dom';

import { useApplications } from '../contexts/ApplicationContext';
import { useAuth } from '../contexts/AuthContext';
import { pageComponentMap } from '../helpers/pageMapping.jsx';
import {
	getApplicationLandingPath,
	getSubApp,
	getSubAppPageComponent,
} from '../helpers/subApps.jsx';
import { PrivateLayout } from '../layouts/PrivateLayout';
import { PublicLayout } from '../layouts/PublicLayout';
import Unauthorized from '../pages/Unauthorized.jsx';

import { routesConfig } from './config';
import { ProtectedRoute } from './ProtectedRoute';

const EnergyAnalyticsDashboard = lazy(
	() => import('../components/Dashboard2/EnergyAnalyticsDashboard')
);

// Suspense fallback for lazy-loaded page chunks — a slim top bar instead of
// a full loader that blanks out the main container, since pages already
// have their own in-container loading UI for actual data fetches.
const RouteLoadingBar = () => (
	<LinearProgress
		sx={{
			position: 'fixed',
			top: 0,
			left: 0,
			right: 0,
			height: 3,
			zIndex: (t) => t.zIndex.modal + 1,
		}}
	/>
);

// Renders whichever page a `/:appCode/:pageCode` URL asks for. This used to
// be N separately-registered <Route> elements, one per (app, page) pair,
// built from `applications` — which meant NO route existed at all until
// that data had loaded. On a hard refresh, `<Routes>` could render one or
// more times in that window; a URL like `/water/logs` matched nothing yet,
// fell through to the catch-all `<Navigate replace>`, and permanently
// rewrote the URL to the default app/page before the real data ever
// arrived. A single static route with URL params is registered from the
// very first render — it always matches — so that race is structurally
// impossible now. Only *authorization* (via ProtectedRoute) still needs
// `applications` to be loaded, and that's already gated by `isRouteLoading`
// below (AppRoutes renders nothing at all until then).
const DynamicAppPage = () => {
	const { appCode, pageCode } = useParams();
	const normalizedAppCode = appCode?.toUpperCase();
	const normalizedPageCode = pageCode?.toUpperCase();
	const Component = pageComponentMap[normalizedPageCode];

	if (!Component) {
		return <Navigate to="/unauthorized" replace />;
	}

	return (
		<ProtectedRoute appCode={normalizedAppCode} pageCode={normalizedPageCode}>
			<Suspense fallback={<RouteLoadingBar />}>
				<Component />
			</Suspense>
		</ProtectedRoute>
	);
};

const DynamicSubAppPage = () => {
	const { appCode, subAppCode, pageCode } = useParams();
	const normalizedAppCode = appCode?.toUpperCase();
	const normalizedSubAppCode = subAppCode?.toUpperCase();
	const normalizedPageCode = pageCode?.toUpperCase();
	const { applications } = useApplications();
	const application = applications.find(
		(app) => app.code === normalizedAppCode
	);
	const subApp = getSubApp(application, normalizedSubAppCode);
	const Component = getSubAppPageComponent(
		normalizedSubAppCode,
		normalizedPageCode
	);

	if (!subApp?.pages.includes(normalizedPageCode) || !Component) {
		return <Navigate to="/unauthorized" replace />;
	}

	return (
		<ProtectedRoute
			appCode={normalizedAppCode}
			subAppCode={normalizedSubAppCode}
			pageCode={normalizedPageCode}
		>
			<Suspense fallback={<RouteLoadingBar />}>
				<Component />
			</Suspense>
		</ProtectedRoute>
	);
};

export const AppRoutes = () => {
	const { user, loading: authLoading } = useAuth();
	const { applications, selectedApp, appLoading } = useApplications();

	const isRouteLoading = authLoading || (user && appLoading);

	// Static public routes
	const publicRoutes = useMemo(
		() => routesConfig.filter((r) => r.layout === 'public'),
		[]
	);

	// Default path for the current app. Parents without pages of their own
	// (e.g. HVAC) land on a sub-app. A logged-in user with nothing renderable
	// goes to /unauthorized — sending them to /login bounced straight back
	// here and looped.
	const getDefaultPagePath = useMemo(() => {
		const activeAppCode = selectedApp || applications?.[0]?.code || null;
		const currentApp = applications.find((a) => a.code === activeAppCode);
		return (
			getApplicationLandingPath(currentApp, user?.landing) ||
			(user ? '/unauthorized' : '/login')
		);
	}, [applications, selectedApp, user]);

	const fallbackPath = user ? getDefaultPagePath : '/login';

	const faviconUrl = user?.branding?.favicon || '';

	useEffect(() => {
		if (!faviconUrl) {
			return;
		}

		let link = document.querySelector("link[rel~='icon']");

		if (!link) {
			link = document.createElement('link');
			link.rel = 'icon';
			document.head.appendChild(link);
		}

		link.href = faviconUrl;
	}, [faviconUrl]);

	if (isRouteLoading) {
		return null;
	}

	return (
		<Routes>
			{/* Public Routes */}
			<Route element={<PublicLayout />}>
				{publicRoutes.map((route) => (
					<Route
						key={route.path}
						path={route.path}
						element={<route.element />}
					/>
				))}
			</Route>

			{/* The mock dashboard is available without an account or app grant. */}
			<Route
				path="/energy/dashboard2"
				element={<Navigate to="/dashboard2" replace />}
			/>
			<Route
				path="/dashboard2"
				element={
					user ? (
						<PrivateLayout />
					) : (
						<main style={{ height: '100dvh' }}>
							<Outlet />
						</main>
					)
				}
			>
				<Route
					index
					element={
						<Suspense fallback={<RouteLoadingBar />}>
							<EnergyAnalyticsDashboard />
						</Suspense>
					}
				/>
			</Route>

			{/* Private Routes */}
			<Route element={<PrivateLayout />}>
				{/* Root redirect to first page of selected app */}
				<Route index element={<Navigate to={getDefaultPagePath} replace />} />

				{/* Every app/page URL — see DynamicAppPage above for why this is
				    one static route instead of one per (app, page) pair. */}
				<Route
					path="/:appCode/:subAppCode/:pageCode"
					element={<DynamicSubAppPage />}
				/>
				<Route path="/:appCode/:pageCode" element={<DynamicAppPage />} />

				{/* Unauthorized page */}
				<Route
					path="/unauthorized"
					element={
						<ProtectedRoute>
							<Unauthorized />
						</ProtectedRoute>
					}
				/>
			</Route>

			{/* Fallback */}
			<Route path="*" element={<Navigate to={fallbackPath} replace />} />
		</Routes>
	);
};
