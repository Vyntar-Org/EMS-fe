const ADMINS = {
	SLAVES: (appName) => `/applications/${appName}/slaves/`,
	SLAVE_LIST: (appName) => `/applications/${appName}/slave-list/`,
	PARAMETERS: (appName) => `/applications/${appName}/parameters/`,
};

const AUTH = {
	LOGOUT: '/auth/logout/',
	LOGIN: '/auth/login/',
	REFRESH: '/auth/refresh/',
	CURRENT_USER: '/auth/me/',
};

const EMS_DASHBOARD = {
	EMS_DASHBOARD_OVERVIEW: '/applications/energy/dashboard-overview/',
	EMS_DASHBOARD_HOURLY_CONSUMPTION:
		'/applications/energy/hourly-consumption-trend/',
	EMS_DASHBOARD_MACHINE_CONSUMPTION:
		'/applications/energy/dashboard-energy-chart/',
	EMS_DASHBOARD_DEMAND_INDICATOR: '/applications/energy/peak-demand-trend/',
	EMS_DASHBOARD_LOAD_BALANCE: '/applications/energy/load-balance/',
};

const EMS_MACHINE_LIST = {
	EMS_MACHINE_LIST_DATA: '/applications/energy/machine-list/',
	EMS_MACHINE_LIST_ACTIVE_POWER: (slaveId) =>
		`/applications/energy/machine-list/active-power-chart/?slave_id=${slaveId}`,
	EMS_MACHINE_LIST_VOLTAGE: (slaveId) =>
		`/applications/energy/machine-list/voltage-chart/?slave_id=${slaveId}`,
	EMS_MACHINE_LIST_CURRENT: (slaveId) =>
		`/applications/energy/machine-list/current-chart/?slave_id=${slaveId}`,
	EMS_MACHINE_LIST_POWER_FACTOR: (slaveId) =>
		`/applications/energy/machine-list/pf-chart/?slave_id=${slaveId}`,
	EMS_MACHINE_LIST_FREQUENCY: (slaveId) =>
		`/applications/energy/machine-list/frequency-chart/?slave_id=${slaveId}`,
};

const EMS_ANALYTICS = {
	EMS_ANALYTICS_DATA: (
		slaveId,
		parameters,
		from_datetime,
		to_datetime,
		isHourly = false
	) =>
		`/applications/energy/analytics/?slave_id=${slaveId}&parameters=${parameters}&from_datetime=${from_datetime}&to_datetime=${to_datetime}&is_hourly=${isHourly}`,
};

const EMS_LOGS = {
	EMS_LOGS_DATA: (
		slaveId,
		parameters,
		from_datetime,
		to_datetime,
		limit = 50,
		offset = 0,
		isDownload = false,
		fileType = 'xlsx'
	) =>
		`/applications/energy/logs/?download=${isDownload}&slave_id=${slaveId}&parameters=${parameters}&start_datetime=${from_datetime}&end_datetime=${to_datetime}&limit=${limit}&offset=${offset}&file_type=${fileType}`,
};

const EMS_REPORTS = {
	EMS_REPORTS_DATE_WISE_CONSUMPTION_DATA: (year, month, mode = 'IMPORT') =>
		`/applications/energy/daily-consumption-reports/?month=${month}&year=${year}&mode=${mode}`,
	EMS_REPORTS_MONTH_WISE_CONSUMPTION_DATA: (year, _month, mode = 'IMPORT') =>
		`/applications/energy/monthly-consumption-reports/?year=${year}&mode=${mode}`,
	EMS_REPORTS_DATE_WISE_READING_DATA: (year, month, mode = 'IMPORT') =>
		`/applications/energy/daily-reading-reports/?month=${month}&year=${year}&mode=${mode}`,
	EMS_REPORTS_DATE_WISE_CONSUMPTION_COST_DATA: (year, month) =>
		`/applications/energy/daily-consumption-cost-reports/?month=${month}&year=${year}`,
	EMS_REPORTS_MONTH_WISE_CONSUMPTION_COST_DATA: (year) =>
		`/applications/energy/monthly-consumption-cost-reports/?year=${year}`,
};

const TEMPERATURE_MACHINE_LIST = {
	TEMPERATURE_MACHINE_LIST_DATA: '/applications/temperature/machine-list/',
	TEMPERATURE_MACHINE_LIST_TREND: (slaveId, parameter, hours = 6) =>
		`/applications/temperature/machine-list-trend/?slave_id=${slaveId}&parameter=${parameter}&hours=${hours}`,
};

const TEMPERATURE_LOGS = {
	TEMPERATURE_LOGS_DATA: (
		slaveId,
		parameters,
		start_datetime,
		end_datetime,
		limit = 50,
		offset = 0,
		isDownload = false
	) =>
		`/applications/temperature/logs/?download=${isDownload}&slave_id=${slaveId}&parameters=${parameters}&start_datetime=${start_datetime}&end_datetime=${end_datetime}&limit=${limit}&offset=${offset}`,
};

const TEMPERATURE_PARAMETERS = {
	TEMPERATURE_PARAMETERS_DATA: '/applications/temperature/parameters/',
};

const TEMPERATURE_ANALYTICS = {
	TEMPERATURE_ANALYTICS_DATA: (
		slaveId,
		parameters,
		from_datetime,
		to_datetime
	) =>
		`/applications/temperature/analytics/?slave_id=${slaveId}&parameters=${parameters}&from_datetime=${from_datetime}&to_datetime=${to_datetime}`,
};

const SOLAR_MACHINE_LIST = {
	SOLAR_MACHINE_LIST_DATA: '/applications/solar/machine-list/',
	SOLAR_MACHINE_LIST_TREND: (slaveId, parameter, hours = 6) =>
		`/applications/solar/machine-list-trend/?slave_id=${slaveId}&parameter=${parameter}&hours=${hours}`,
};

const FIRE_SAFETY_MACHINE_LIST = {
	FIRE_SAFETY_MACHINE_LIST_DATA: '/applications/fire-safety/machine-list/',
	FIRE_SAFETY_MACHINE_LIST_TREND: (slaveId, parameter, hours = 6) =>
		`/applications/fire-safety/machine-list-trend/?slave_id=${slaveId}&parameter=${parameter}&hours=${hours}`,
};

const FIRE_SAFETY_ANALYTICS = {
	FIRE_SAFETY_ANALYTICS_DATA: (
		slaveId,
		parameters,
		from_datetime,
		to_datetime
	) =>
		`/applications/fire-safety/analytics/?slave_id=${slaveId}&parameters=${parameters}&from_datetime=${from_datetime}&to_datetime=${to_datetime}`,
};

const FIRE_SAFETY_LOGS = {
	FIRE_SAFETY_LOGS_DATA: (
		slaveId,
		parameters,
		start_datetime,
		end_datetime,
		limit = 50,
		offset = 0,
		isDownload = false
	) => {
		return `/applications/fire-safety/logs/?download=${isDownload}&slave_id=${slaveId}&parameters=${parameters}&start_datetime=${start_datetime}&end_datetime=${end_datetime}&limit=${limit}&offset=${offset}`;
	},
};

const COMPRESSOR_MACHINE_LIST = {
	COMPRESSOR_MACHINE_LIST_DATA: '/applications/compressor/machine-list/',
	COMPRESSOR_MACHINE_LIST_TREND: (slaveId, parameter, hours = 6) =>
		`/applications/compressor/machine-list-trend/?slave_id=${slaveId}&parameter=${parameter}&hours=${hours}`,
	COMPRESSOR_DOWNTIME_HISTORY: (slaveId, hours = 48) =>
		`/applications/compressor/downtime/history/?slave_id=${slaveId}&hours=${hours}`,
};

const COMPRESSOR_LOGS = {
	COMPRESSOR_LOGS_DATA: (
		slaveId,
		parameters,
		start_datetime,
		end_datetime,
		limit = 50,
		offset = 0,
		isDownload = false
	) => {
		return `/applications/compressor/logs/?download=${isDownload}&slave_id=${slaveId}&parameters=${parameters}&start_datetime=${start_datetime}&end_datetime=${end_datetime}&limit=${limit}&offset=${offset}`;
	},
};

const COMPRESSOR_ANALYTICS = {
	COMPRESSOR_ANALYTICS_DATA: (
		slaveId,
		parameters,
		from_datetime,
		to_datetime
	) =>
		`/applications/compressor/analytics/?slave_id=${slaveId}&parameters=${parameters}&from=${from_datetime}&to=${to_datetime}`,
};

const SPINNING_MACHINE_LIST = {
	SPINNING_MACHINE_LIST_DATA: '/applications/spinning/machine-list/',
	SPINNING_MACHINE_LIST_TREND: (slaveId, parameter, hours = 6) =>
		`/applications/spinning/machine-list-trend/?slave_id=${slaveId}&parameter=${parameter}&hours=${hours}`,
	SPINNING_DOWNTIME_HISTORY: (slaveId, hours = 48) =>
		`/applications/spinning/downtime/history/?slave_id=${slaveId}&hours=${hours}`,
};

const SPINNING_LOGS = {
	SPINNING_LOGS_DATA: (
		slaveId,
		parameters,
		start_datetime,
		end_datetime,
		limit = 50,
		offset = 0,
		isDownload = false
	) => {
		return `/applications/spinning/logs/?download=${isDownload}&slave_id=${slaveId}&parameters=${parameters}&start_datetime=${start_datetime}&end_datetime=${end_datetime}&limit=${limit}&offset=${offset}`;
	},
};

const SPINNING_ANALYTICS = {
	SPINNING_ANALYTICS_DATA: (slaveId, parameters, from_datetime, to_datetime) =>
		`/applications/spinning/analytics/?slave_id=${slaveId}&parameters=${parameters}&from=${from_datetime}&to=${to_datetime}`,
};

const SOLAR_LOGS = {
	SOLAR_LOGS_DATA: (
		slaveId,
		parameters,
		start_datetime,
		end_datetime,
		limit = 50,
		offset = 0,
		isDownload = false
	) =>
		`/applications/solar/logs/?download=${isDownload}&slave_id=${slaveId}&parameters=${parameters}&start_datetime=${start_datetime}&end_datetime=${end_datetime}&limit=${limit}&offset=${offset}`,
};

const SOLAR_ANALYTICS = {
	SOLAR_ANALYTICS_DATA: (slaveId, parameters, from_datetime, to_datetime) =>
		`/applications/solar/analytics/?slave_id=${slaveId}&parameters=${parameters}&from_datetime=${from_datetime}&to_datetime=${to_datetime}`,
};

// AHU is an HVAC sub-app, so its endpoints live under the parent's path
// (see the AHU Frontend Integration Guide), not as a top-level application.
const AHU_ROOT = '/applications/hvac/ahu/';

const toQuery = (params) =>
	new URLSearchParams(
		Object.entries(params).filter(
			([, value]) => value !== undefined && value !== null && value !== ''
		)
	).toString();

const AHU = {
	AHU_MACHINE_LIST_DATA: `${AHU_ROOT}machine-list/`,
	// parameter: sensor_temperature | actuator_percentage | set_temperature
	AHU_MACHINE_LIST_TREND: (slaveId, parameter, hours = 6) =>
		`${AHU_ROOT}machine-list-trend/?${toQuery({
			slave_id: slaveId,
			parameter,
			hours,
		})}`,
	AHU_SLAVES: `${AHU_ROOT}slaves/`,
	// POST — takes `device_uid` (not the slave id).
	AHU_COMMAND_CONTROL: `${AHU_ROOT}command-control/`,
	// Exactly one of `command_id` / `device_uid` is sent.
	AHU_COMMAND_STATUS: ({ commandId, deviceUid }) =>
		`${AHU_ROOT}command-control/status/?${toQuery(
			commandId !== undefined && commandId !== null
				? { command_id: commandId }
				: { device_uid: deviceUid }
		)}`,
	// The AHU logs API always returns every reading field and takes no
	// parameter filter; the column selection is applied client-side.
	AHU_LOGS_DATA: (
		slaveId,
		start_datetime,
		end_datetime,
		limit = 100,
		offset = 0
	) =>
		`${AHU_ROOT}logs/?${toQuery({
			slave_id: slaveId,
			start_datetime,
			end_datetime,
			limit,
			offset,
		})}`,
	AHU_ANALYTICS_DATA: (slaveId, parameters, from_datetime, to_datetime) =>
		`${AHU_ROOT}analytics/?${toQuery({
			slave_id: slaveId,
			parameters,
			from_datetime,
			to_datetime,
		})}`,
};

const WATER_DASHBOARD = {
	WATER_DASHBOARD_OVERVIEW: '/applications/water/dashboard-overview/',
	WATER_DASHBOARD_DAILY_CONSUMPTION: (slaveId) =>
		`/applications/water/daily-consumption/?slave_id=${slaveId}`,
};

// Admin-only management of the dashboard's KPI cards (Settings page).
const WATER_KPI_CARDS = {
	WATER_KPI_CARDS: '/applications/water/kpi-cards/',
	WATER_KPI_CARD_DETAIL: (cardId) => `/applications/water/kpi-cards/${cardId}/`,
};

const WATER_MACHINE_LIST = {
	WATER_MACHINE_LIST_DATA: '/applications/water/machine-list/',
	WATER_MACHINE_LIST_TREND: (slaveId) =>
		`/applications/water/machine-trend/?slave_id=${slaveId}`,
};

const WATER_ANALYTICS = {
	WATER_ANALYTICS_DATA: (slaveId, parameters, start_datetime, end_datetime) =>
		`/applications/water/analytics/?slave_id=${slaveId}&parameters=${parameters}&start_datetime=${start_datetime}&end_datetime=${end_datetime}`,
};

const WATER_LOGS = {
	WATER_LOGS_DATA: (
		slaveId,
		parameters,
		start_datetime,
		end_datetime,
		limit = 50,
		offset = 0,
		isDownload = false
	) =>
		`/applications/water/logs/?download=${isDownload}&slave_id=${slaveId}&parameters=${parameters}&start_datetime=${start_datetime}&end_datetime=${end_datetime}&limit=${limit}&offset=${offset}`,
};

const WATER_REPORTS = {
	WATER_REPORTS_DATE_WISE_CONSUMPTION_DATA: (year, month) =>
		`/applications/water/daily-consumption-reports/?month=${month}&year=${year}`,
	WATER_REPORTS_MONTH_WISE_CONSUMPTION_DATA: (year) =>
		`/applications/water/monthly-consumption-reports/?year=${year}`,
	WATER_REPORTS_DATE_WISE_READING_DATA: (year, month) =>
		`/applications/water/daily-reading-reports/?month=${month}&year=${year}`,
};

const FUEL_DASHBOARD = {
	FUEL_DASHBOARD_ONLINE_OFFLINE_SUMMARY:
		'/applications/fuel/online-offline-summary/',
	FUEL_DASHBOARD_DAILY_CONSUMPTION: (slaveId) =>
		`/applications/fuel/daily-consumption/?slave_id=${slaveId}`,
};

const FUEL_MACHINE_LIST = {
	FUEL_MACHINE_LIST_DATA: '/applications/fuel/machine-list/',
	FUEL_MACHINE_LIST_TREND: (slaveId, parameter) =>
		`/applications/fuel/machine-trend/?slave_id=${slaveId}&parameter=${parameter}`,
};

const FUEL_ANALYTICS = {
	FUEL_ANALYTICS_DATA: (slaveId, parameters, start_datetime, end_datetime) =>
		`/applications/fuel/analytics/?slave_id=${slaveId}&parameters=${parameters}&start_datetime=${start_datetime}&end_datetime=${end_datetime}`,
};

const FUEL_LOGS = {
	FUEL_LOGS_DATA: (
		slaveId,
		parameters,
		start_datetime,
		end_datetime,
		limit = 50,
		offset = 0,
		isDownload = false
	) =>
		`/applications/fuel/logs/?download=${isDownload}&slave_id=${slaveId}&parameters=${parameters}&start_datetime=${start_datetime}&end_datetime=${end_datetime}&limit=${limit}&offset=${offset}`,
};

const FUEL_REPORTS = {
	FUEL_REPORTS_DATE_WISE_CONSUMPTION_DATA: (year, month) =>
		`/applications/fuel/daily-consumption-reports/?month=${month}&year=${year}`,
	FUEL_REPORTS_MONTH_WISE_CONSUMPTION_DATA: (year) =>
		`/applications/fuel/monthly-consumption-reports/?year=${year}`,
};

const STP_DASHBOARD = {
	STP_DASHBOARD_OVERVIEW: '/applications/stp/dashboard/summary/',
	STP_DASHBOARD_HISTORICAL_TRENDS:
		'/applications/stp/dashboard/historical-trends/',
	STP_DASHBOARD_WATER_COMPARISON:
		'/applications/stp/dashboard/water-comparison/',
};

const STP_MACHINE_LIST = {
	STP_MACHINE_LIST_DATA: '/applications/stp/machine-list/',
	STP_MACHINE_LIST_TREND: (slaveId, parameter) =>
		`/applications/stp/machine-list-trend/?slave_id=${slaveId}&parameter=${parameter}`,
};

const STP_ANALYTICS = {
	STP_ANALYTICS_DATA: (slaveId, parameters, start_datetime, end_datetime) =>
		`/applications/stp/analytics/?slave_id=${slaveId}&parameters=${parameters}&start_datetime=${start_datetime}&end_datetime=${end_datetime}`,
};

const STP_LOGS = {
	STP_LOGS_DATA: (
		slaveId,
		parameters,
		start_datetime,
		end_datetime,
		limit = 50,
		offset = 0,
		isDownload = false
	) =>
		`/applications/stp/logs/?download=${isDownload}&slave_id=${slaveId}&parameters=${parameters}&start_datetime=${start_datetime}&end_datetime=${end_datetime}&limit=${limit}&offset=${offset}`,
};

const STP_REPORTS = {
	STP_REPORTS_DATE_WISE_CONSUMPTION_DATA: (year, month) =>
		`/applications/stp/daily-reports/?month=${month}&year=${year}`,
	STP_REPORTS_MONTH_WISE_CONSUMPTION_DATA: (year) =>
		`/applications/stp/monthly-reports/?year=${year}`,
	STP_REPORTS_DATE_WISE_READING_DATA: (year, month) =>
		`/applications/stp/daily-reading-reports/?month=${month}&year=${year}`,
};

const WEATHER_SHARED = {
	WEATHER_SLAVES_DATA: '/applications/weather/slaves/',
};

const WEATHER_DASHBOARD = {
	WEATHER_DASHBOARD_OVERVIEW: '/applications/weather/dashboard/kpi-cards/',
	WEATHER_DASHBOARD_RAINFALL:
		'/applications/weather/dashboard/rainfall-temp-pressure-trend/',
	WEATHER_DASHBOARD_WIND_DIRECTION:
		'/applications/weather/dashboard/wind-direction-distribution/',
	WEATHER_DASHBOARD_AIR_QUALITY:
		'/applications/weather/dashboard/air-quality-trend/',
	WEATHER_DASHBOARD_IRRADIANCE:
		'/applications/weather/dashboard/solar-irradiance-trend/',
	WEATHER_DASHBOARD_SITE_LOCATION:
		'/applications/weather/dashboard/site-location/',
};

const WEATHER_MACHINE_LIST = {
	WEATHER_MACHINE_LIST_DATA: '/applications/weather/machine-list/',
	WEATHER_MACHINE_LIST_TREND: '/applications/weather/machine-list-trend/',
};

const WEATHER_ANALYTICS = {
	WEATHER_ANALYTICS_PARAMETERS_DATA:
		'/applications/weather/analytics/parameters/',
	WEATHER_ANALYTICS_DATA: '/applications/weather/analytics/',
};

const WEATHER_LOGS = {
	WEATHER_LOGS_PARAMETERS_DATA: '/applications/weather/logs/parameters/',
	WEATHER_LOGS_DATA: '/applications/weather/logs/',
	WEATHER_DOWNLOAD_LOGS_DATA: '/applications/weather/logs/download/',
};

const WEATHER_REPORTS = {
	WEATHER_DAYWISE_RAINFALL_REPORT:
		'/applications/weather/reports/daywise-rainfall/',
	WEATHER_DAYWISE_RAINFALL_DOWNLOAD:
		'/applications/weather/reports/daywise-rainfall/download/',
	WEATHER_MONTHWISE_RAINFALL_REPORT:
		'/applications/weather/reports/monthwise-rainfall/',
	WEATHER_MONTHWISE_RAINFALL_DOWNLOAD:
		'/applications/weather/reports/monthwise-rainfall/download/',
};

const FLOWMETER_DASHBOARD = {
	FLOWMETER_DASHBOARD_OVERVIEW: '/applications/flowmeter/dashboard/summary/',
	FLOWMETER_DASHBOARD_WATER_COMPARISON:
		'/applications/flowmeter/dashboard/water-comparison/',
};

const FLOWMETER_MACHINE_LIST = {
	FLOWMETER_MACHINE_LIST_DATA: '/applications/flowmeter/machine-list/',
	FLOWMETER_MACHINE_LIST_TREND: (slaveId, parameter) =>
		`/applications/flowmeter/machine-list-trend/?slave_id=${slaveId}&parameter=${parameter}`,
};

const FLOWMETER_ANALYTICS = {
	FLOWMETER_ANALYTICS_DATA: (
		slaveId,
		parameters,
		start_datetime,
		end_datetime
	) =>
		`/applications/flowmeter/analytics/?slave_id=${slaveId}&parameters=${parameters}&start_datetime=${start_datetime}&end_datetime=${end_datetime}`,
};

const FLOWMETER_LOGS = {
	FLOWMETER_LOGS_DATA: (
		slaveId,
		parameters,
		start_datetime,
		end_datetime,
		limit = 50,
		offset = 0,
		isDownload = false
	) =>
		`/applications/flowmeter/logs/?download=${isDownload}&slave_id=${slaveId}&parameters=${parameters}&start_datetime=${start_datetime}&end_datetime=${end_datetime}&limit=${limit}&offset=${offset}`,
};

const FLOWMETER_REPORTS = {
	FLOWMETER_REPORTS_DATE_WISE_CONSUMPTION_DATA: (year, month) =>
		`/applications/flowmeter/daily-consumption-reports/?month=${month}&year=${year}`,
	FLOWMETER_REPORTS_MONTH_WISE_CONSUMPTION_DATA: (year) =>
		`/applications/flowmeter/monthly-consumption-reports/?year=${year}`,
	FLOWMETER_REPORTS_DATE_WISE_READING_DATA: (year, month) =>
		`/applications/flowmeter/daily-reading-reports/?month=${month}&year=${year}`,
};

const waterMonitoringBasePath = new URL(
	import.meta.env.VITE_API_BASE_URL || '/',
	'http://local.invalid'
).pathname.replace(/\/$/, '');
const WATER_MONITORING_ROOT =
	(waterMonitoringBasePath.endsWith('/api') ? '' : '/api') +
	'/applications/oht/';

const WATER_MONITORING = {
	WATER_MONITORING_MACHINE_LIST: WATER_MONITORING_ROOT + 'machine-list/',
	WATER_MONITORING_TREND: WATER_MONITORING_ROOT + 'machine-list-trend/',
	WATER_MONITORING_MOTOR_CONTROL: WATER_MONITORING_ROOT + 'motor-control/',
	WATER_MONITORING_CONTROL_TYPE_CONTROL:
		WATER_MONITORING_ROOT + 'control-type-control/',
	WATER_MONITORING_MOTOR_STATUS:
		WATER_MONITORING_ROOT + 'motor-control/status/',
	WATER_MONITORING_LOGS: WATER_MONITORING_ROOT + 'logs/',
	WATER_MONITORING_ANALYTICS: WATER_MONITORING_ROOT + 'analytics/',
	WATER_MONITORING_DAILY_CONSUMPTION:
		WATER_MONITORING_ROOT + 'daily-consumption-reports/',
	WATER_MONITORING_MONTHLY_CONSUMPTION:
		WATER_MONITORING_ROOT + 'monthly-consumption-reports/',
	WATER_MONITORING_DAILY_READING:
		WATER_MONITORING_ROOT + 'daily-reading-reports/',
	WATER_MONITORING_DAILY_RUNNING_HOURS:
		WATER_MONITORING_ROOT + 'daily-running-hours-reports/',
	WATER_MONITORING_MONTHLY_RUNNING_HOURS:
		WATER_MONITORING_ROOT + 'monthly-running-hours-reports/',
};

export function getWaterMonitoringDashboardUrls(config) {
	const names = [
		'components_url',
		'layout_url',
		'telemetry_url',
		'command_url',
		'command_status_url',
	];
	const urls = Object.fromEntries(
		names.map((name) => {
			const value = config[name];
			const valid =
				typeof value === 'string' &&
				/^\/(?!\/)/.test(value) &&
				!/[\\#]/.test(value);
			return [name, valid ? value : null];
		})
	);
	const preview =
		config.provider !== 'api' && !names.some((name) => config[name]);
	return { urls, preview };
}

export const API_URLS = {
	...WATER_MONITORING,
	...ADMINS,
	...AUTH,
	...EMS_DASHBOARD,
	...EMS_MACHINE_LIST,
	...EMS_ANALYTICS,
	...TEMPERATURE_MACHINE_LIST,
	...TEMPERATURE_LOGS,
	...TEMPERATURE_PARAMETERS,
	...TEMPERATURE_ANALYTICS,
	...EMS_LOGS,
	...EMS_REPORTS,
	...SOLAR_LOGS,
	...SOLAR_ANALYTICS,
	...SOLAR_MACHINE_LIST,
	...AHU,
	...FIRE_SAFETY_MACHINE_LIST,
	...FIRE_SAFETY_ANALYTICS,
	...FIRE_SAFETY_LOGS,
	...COMPRESSOR_MACHINE_LIST,
	...COMPRESSOR_LOGS,
	...COMPRESSOR_ANALYTICS,
	...SPINNING_MACHINE_LIST,
	...SPINNING_LOGS,
	...SPINNING_ANALYTICS,
	...WATER_DASHBOARD,
	...WATER_KPI_CARDS,
	...WATER_MACHINE_LIST,
	...WATER_ANALYTICS,
	...WATER_LOGS,
	...WATER_REPORTS,
	...FUEL_REPORTS,
	...FUEL_DASHBOARD,
	...FUEL_MACHINE_LIST,
	...FUEL_ANALYTICS,
	...FUEL_LOGS,
	...STP_DASHBOARD,
	...STP_MACHINE_LIST,
	...STP_ANALYTICS,
	...STP_LOGS,
	...STP_REPORTS,
	...WEATHER_SHARED,
	...WEATHER_DASHBOARD,
	...WEATHER_MACHINE_LIST,
	...WEATHER_ANALYTICS,
	...WEATHER_LOGS,
	...WEATHER_REPORTS,
	...FLOWMETER_DASHBOARD,
	...FLOWMETER_MACHINE_LIST,
	...FLOWMETER_ANALYTICS,
	...FLOWMETER_LOGS,
	...FLOWMETER_REPORTS,
};
