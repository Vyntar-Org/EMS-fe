import { Box } from '@mui/material';
import { useLocation } from 'react-router-dom';

import EnergyReports from '../components/Reports/EnergyReports';
import FlowMeterReports from '../components/Reports/FlowMeterReports';
import STPReports from '../components/Reports/STPReports';
import FuelReports from '../components/Reports/FuelReports';
import OHTReports from '../components/Reports/OHT/OHTReports';
import WaterReports from '../components/Reports/WaterReports';
import WeatherStationReports from '../components/Reports/WeatherStationReports';
import { getAppCodeFromPath } from '../helpers/pageMapping.jsx';

const REPORTS_CONFIG = {
	OHT: OHTReports,
	WATER_MONITOR: OHTReports,
	ENERGY: EnergyReports,
	WATER: WaterReports,
	FUEL: FuelReports,
	FLOWMETER: FlowMeterReports,
	STP: STPReports,
	WEATHER: WeatherStationReports,
};

const Reports = () => {
	// Driven by the URL itself (route is always `/<appCode>/reports`), not
	// by ApplicationContext's `selectedApp` — that avoids ever showing the
	// wrong app's reports while that context is still resolving, e.g. on a
	// hard refresh.
	const location = useLocation();
	const appCode = getAppCodeFromPath(location.pathname);
	const ReportsComponent = REPORTS_CONFIG[appCode];

	return (
		<Box sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
			{ReportsComponent ? <ReportsComponent /> : <>Reports not found</>}
		</Box>
	);
};

export default Reports;
