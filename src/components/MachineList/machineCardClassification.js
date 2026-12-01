export const MACHINE_CARD_KIND = {
	WATER_LEVEL: 'WATER_LEVEL',
	WATER_QUALITY: 'WATER_QUALITY',
	STANDARD: 'STANDARD',
};

// Backend `ui_card_type` values (EMS-backend apps/devices/models.py UICardType)
export const UI_CARD_TYPE = {
	FLOW: 'FLOW_CARD',
	QUALITY: 'QUALITY_CARD',
	TANK: 'TANK_CARD',
	GENERIC: 'GENERIC_CARD',
};

const CONSUMPTION_METRIC_KEYS = new Set([
	'today_consumption',
	'mtd_consumption',
]);

const getUiCardType = (machine) =>
	String(machine?.ui_card_type || '')
		.trim()
		.toUpperCase();

// Same keys the backend uses to mark a slave QUALITY_CARD
// (EMS-backend scripts/stp_mqtt_sub.py: ph, tds, cod, bod).
export const isWaterQualityMetric = (metric) => {
	const identifiers = [metric?.metric_key, metric?.label]
		.filter(Boolean)
		.map((value) => String(value).trim().toLowerCase());

	return identifiers.some((value) =>
		/(^|[^a-z0-9])(tds|ph|p\.h|cod|bod)(?=$|[^a-z0-9])/.test(value)
	);
};

export const isQualityCardType = (machine) =>
	getUiCardType(machine) === UI_CARD_TYPE.QUALITY;

export const getMachineCardKind = (machine) => {
	const uiCardType = getUiCardType(machine);

	// The backend's ui_card_type decides the design whenever it names one.
	if (uiCardType === UI_CARD_TYPE.TANK) {
		return MACHINE_CARD_KIND.WATER_LEVEL;
	}
	if (uiCardType === UI_CARD_TYPE.QUALITY) {
		return MACHINE_CARD_KIND.WATER_QUALITY;
	}
	if (uiCardType === UI_CARD_TYPE.FLOW) {
		return MACHINE_CARD_KIND.STANDARD;
	}

	// GENERIC_CARD or missing type: fall back to the metric names.
	if (machine?.metrics?.some(isWaterQualityMetric)) {
		return MACHINE_CARD_KIND.WATER_QUALITY;
	}

	return MACHINE_CARD_KIND.STANDARD;
};

// Metrics shown as individual quality monitor cards. A QUALITY_CARD slave
// shows every reading it reports; an inferred one shows only quality readings.
export const getWaterQualityMetrics = (machine, operationalMetrics = []) =>
	isQualityCardType(machine)
		? operationalMetrics
		: operationalMetrics.filter(isWaterQualityMetric);

export const getOperationalMetrics = (machine) =>
	(machine?.metrics || []).filter(
		(metric) => !CONSUMPTION_METRIC_KEYS.has(metric?.metric_key)
	);

export const getConsumptionMetric = (machine, metricKey) =>
	machine?.metrics?.find((metric) => metric?.metric_key === metricKey);

export const getWaterLevelMetrics = (metrics = []) =>
	metrics.filter((metric) =>
		String(metric?.metric_key || metric?.label || '')
			.trim()
			.toLowerCase()
			.startsWith('level')
	);
