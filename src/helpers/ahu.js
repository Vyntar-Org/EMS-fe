import dayjs from 'dayjs';

// Machine `status` from GET hvac/ahu/machine-list/. New statuses may be added
// by the backend later, so anything not listed falls back to UNKNOWN_STATUS.
export const AHU_MACHINE_STATUS = {
	NORMAL: { label: 'NORMAL', color: '#16A34A' },
	OFF: { label: 'OFF', color: '#64748B' },
	OFFLINE: { label: 'OFFLINE', color: '#EF3340' },
	HIGH_TEMP: { label: 'HIGH TEMP', color: '#F59E0B' },
	CHILLED_WATER_FAULT: { label: 'CHILLED WATER FAULT', color: '#DC2626' },
	PT1000_FAULT: { label: 'PT1000 FAULT', color: '#DC2626' },
};

const UNKNOWN_STATUS_COLOR = '#64748B';

export const getAhuStatusMeta = (status) =>
	AHU_MACHINE_STATUS[status] || {
		label: status ? String(status).replaceAll('_', ' ') : 'UNKNOWN',
		color: UNKNOWN_STATUS_COLOR,
	};

// Same threshold the backend uses for HIGH_TEMP, so the card's range badge
// and its status pill agree. UI-only heuristic, pending design confirmation.
export const AHU_HIGH_TEMP_DELTA = 3;
// How far either side of the setpoint the COOL–WARM bar spans.
const AHU_RANGE_HALF_SPAN = AHU_HIGH_TEMP_DELTA * 2;

export const getAhuTemperatureZone = (sensorTemperature, setTemperature) => {
	const sensor = Number(sensorTemperature);
	const setpoint = Number(setTemperature);
	if (
		sensorTemperature === null ||
		sensorTemperature === undefined ||
		setTemperature === null ||
		setTemperature === undefined ||
		!Number.isFinite(sensor) ||
		!Number.isFinite(setpoint)
	) {
		return { zone: null, percent: null, min: null, max: null };
	}

	const delta = sensor - setpoint;
	const zone =
		delta >= AHU_HIGH_TEMP_DELTA
			? 'WARM'
			: delta <= -AHU_HIGH_TEMP_DELTA
			  ? 'COOL'
			  : 'OPTIMAL';
	const percent = Math.max(
		0,
		Math.min(
			100,
			((delta + AHU_RANGE_HALF_SPAN) / (AHU_RANGE_HALF_SPAN * 2)) * 100
		)
	);

	return {
		zone,
		percent,
		min: setpoint - AHU_RANGE_HALF_SPAN,
		max: setpoint + AHU_RANGE_HALF_SPAN,
	};
};

// All AHU timestamps are naive IST wall-clock strings. dayjs reads a string
// without an offset as wall-clock and formats it back unchanged.
export const formatAhuTimestamp = (
	value,
	format = 'DD MMM YYYY, hh:mm:ss a'
) => {
	if (!value) {
		return '';
	}
	const date = dayjs(value);
	return date.isValid() ? date.format(format) : String(value);
};

export const AHU_MODE_LABELS = { AUTO: 'Auto', MANUAL: 'Manual' };
export const AHU_VFD_LABELS = { ON: 'ON', OFF: 'OFF' };

// --- Command control ------------------------------------------------------

// Request body enums: ahu_mode 1 = Auto, 0 = Manual; ahu_status 1 = on, 0 = off.
export const ahuModeToCommand = (mode) =>
	mode === 'AUTO' ? 1 : mode === 'MANUAL' ? 0 : null;
export const ahuStatusToCommand = (status) =>
	status === 'ON' ? 1 : status === 'OFF' ? 0 : null;

// Highest setpoint the Control AHU form accepts.
export const AHU_SETPOINT_MAX = 40;

export const AHU_COMMAND_IN_FLIGHT = ['PENDING', 'PUBLISHED'];
export const AHU_COMMAND_POLL_MS = 2500;
// How long the control dialog waits for the device to ACK before giving up.
export const AHU_COMMAND_POLL_CAP_MS = 30_000;

export const isAhuCommandInFlight = (command) =>
	AHU_COMMAND_IN_FLIGHT.includes(command?.status);

// When the command was requested, in ms, or null if unknown. Uses
// requested_at (timezone-aware) rather than published_at, which the backend
// stores as a naive IST wall-clock.
export const getAhuCommandRequestedAt = (command) => {
	const requestedAt = dayjs(command?.requested_at);
	return command?.requested_at && requestedAt.isValid()
		? requestedAt.valueOf()
		: null;
};

// An in-flight command older than the ACK window will never be acknowledged.
// The backend only marks it TIMED_OUT when the next command is sent (or by a
// sweep), so the status API can keep reporting it as PUBLISHED. Treat it as
// over, so it doesn't lock the controls every time the dialog is opened.
export const isAhuCommandStale = (command) => {
	const requestedAt = getAhuCommandRequestedAt(command);
	return (
		requestedAt !== null && Date.now() - requestedAt >= AHU_COMMAND_POLL_CAP_MS
	);
};

// --- Card illustration ----------------------------------------------------

// The running SVG animates the fan and airflow; the stopped one is the same
// drawing held still. Offline also uses the still drawing, because the real
// fan state is unknown.
export const AHU_DIAGRAM_STATES = {
	running: {
		image: '/assets/ahu/ahu-color-chilled-water.svg',
		message: 'Illustrative airflow from intake to supply. Fan rotating.',
		color: '#1CAA65',
	},
	stopped: {
		image: '/assets/ahu/ahu-color-chilled-water-stopped.svg',
		message: 'Fan stopped. No airflow animation.',
		color: '#64748B',
	},
	offline: {
		image: '/assets/ahu/ahu-color-chilled-water-stopped.svg',
		message: 'Communication unavailable. Actual fan and airflow state unknown.',
		color: '#E11D48',
	},
};

export const getAhuDiagramState = (machine) => {
	if (machine?.status === 'OFFLINE') {
		return 'offline';
	}
	if (machine?.status === 'OFF' || machine?.ahu_status !== 'ON') {
		return 'stopped';
	}
	return 'running';
};

// Machine list refresh: there is no push channel, so the grid polls.
export const AHU_MACHINE_LIST_POLL_MS = 30_000;
