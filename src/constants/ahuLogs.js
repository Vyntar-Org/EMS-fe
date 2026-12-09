// Field names follow the AHU API (GET hvac/ahu/logs/ and analytics/).
export const AHU_LOG_COLUMN_MAPPING = {
	timestamp: 'Timestamp (IST)',
	sensor_temperature: 'RA Temperature (°C)',
	actuator_percentage: 'Actuator (%)',
	set_temperature: 'Setpoint (°C)',
	ahu_mode: 'AHU Mode',
	ahu_status: 'AHU Status',
};

// Logs: every column the API returns. The selection only narrows the table.
export const AHU_LOG_PARAMETER_OPTIONS = [
	{ label: 'RA Temperature (°C)', value: 'sensor_temperature' },
	{ label: 'Actuator (%)', value: 'actuator_percentage' },
	{ label: 'Setpoint (°C)', value: 'set_temperature' },
	{ label: 'AHU Mode', value: 'ahu_mode' },
	{ label: 'AHU Status', value: 'ahu_status' },
];

// Analytics: only the numeric series the analytics API can plot.
export const AHU_ANALYTICS_PARAMETER_OPTIONS = [
	{ label: 'RA Temperature', value: 'sensor_temperature' },
	{ label: 'Actuator', value: 'actuator_percentage' },
	{ label: 'Setpoint', value: 'set_temperature' },
];

export const AHU_ANALYTICS_LABELS = Object.fromEntries(
	AHU_ANALYTICS_PARAMETER_OPTIONS.map(({ label, value }) => [value, label])
);

// Every non-2xx AHU response uses the standard envelope; `errors.detail`
// carries the specific reason (e.g. a 400 validation message).
export const getAhuErrorMessage = (error, fallback) => {
	const detail =
		error?.data?.errors?.detail ?? error?.data?.message ?? error?.message;
	return typeof detail === 'string' && detail ? detail : fallback;
};
