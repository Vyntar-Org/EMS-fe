// Preserve the backend alert classifications; do not infer thresholds from readings.
export function tankLevelAlert(alerts = []) {
	const labels = (alerts ?? []).map((alert) =>
		String(alert).replaceAll('_', ' ').trim().toLowerCase()
	);
	if (
		labels.some((label) => ['low level', 'low water level'].includes(label))
	) {
		return 'low';
	}
	if (
		labels.some((label) => ['high level', 'high water level'].includes(label))
	) {
		return 'high';
	}
	return null;
}
