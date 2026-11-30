import {
	Alert,
	Box,
	Button,
	MenuItem,
	TextField,
	Typography,
} from '@mui/material';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';

import { api } from '../../../helpers/api';
import { API_URLS } from '../../../helpers/apiUrls';
import { smartParseDate } from '../../../helpers/dateParse';
import { numericReading, waterMachineTitle } from '../../../helpers/oht';
import CustomApexChart from '../../common/CustomApexChart';
import NoDataFound from '../../common/errors/NoDataFound';
import { Loading } from '../../common/Loading';
import { APP_ACCENT_COLOR } from '../../common/MachineCardBits';
import { waterApiError } from '../../OHT/useOHTMotorCommand';

const parameters = [
	{ label: 'Tank Level', value: 'tank_level' },
	{ label: 'Flow Rate', value: 'flowrate' },
	{ label: 'Totalizer', value: 'totalizer' },
];
const colors = [APP_ACCENT_COLOR.WATER];
const TREND_HOURS = 6;

export default function OHTMachineTrend({ machine, scope }) {
	const [parameter, setParameter] = useState('tank_level');
	const trend = useQuery({
		queryKey: [
			'water-monitor',
			scope,
			'machine-trend',
			machine.slave_id,
			parameter,
			TREND_HOURS,
		],
		queryFn: ({ signal }) =>
			getWaterTrend({ slaveId: machine.slave_id, parameter, signal }),
		retry: false,
	});
	const label = parameters.find((item) => item.value === parameter).label;
	const unit = trend.data?.meta?.unit;
	// Preserve missing readings as chart gaps and discard unusable timestamps.
	const points = (trend.data?.points ?? []).flatMap(({ timestamp, value }) => {
		const date = smartParseDate(timestamp);
		return date ? [[date.valueOf(), value]] : [];
	});
	const title = waterMachineTitle(machine);
	return (
		<Box minWidth={0}>
			<Box display="flex" alignItems="center" flexWrap="wrap" gap={1.5} pt={1}>
				<TextField
					select
					sx={{ width: 210, maxWidth: '100%' }}
					label="Parameter"
					size="small"
					value={parameter}
					onChange={(event) => setParameter(event.target.value)}
				>
					{parameters.map(({ value, label: optionLabel }) => (
						<MenuItem key={value} value={value}>
							{optionLabel}
						</MenuItem>
					))}
				</TextField>
				<Typography variant="body2" color="text.secondary">
					Last {TREND_HOURS} hours
				</Typography>
			</Box>
			<Box
				height={{
					xs: 'min(320px, calc(90dvh - 140px))',
					sm: 'min(500px, calc(80vh - 150px))',
				}}
				mt={1}
			>
				{trend.isPending ? (
					<Loading />
				) : trend.isError ? (
					<Alert
						severity="error"
						action={<Button onClick={() => trend.refetch()}>Retry</Button>}
					>
						{waterApiError(trend.error, 'Unable to load trend.')}
					</Alert>
				) : points.some(([, value]) => value !== null) ? (
					<CustomApexChart
						series={[
							{
								name: `${title} · ${label}${unit ? ` (${unit})` : ''}`,
								data: points,
							},
						]}
						type="line"
						colors={colors}
						xAxesType="datetime"
						height="100%"
						unit={unit}
					/>
				) : (
					<NoDataFound message="No machine readings received yet — data appears once the device reports" />
				)}
			</Box>
		</Box>
	);
}

async function getWaterTrend({ slaveId, parameter, signal }) {
	if (!['tank_level', 'flowrate', 'totalizer'].includes(parameter)) {
		throw new Error('Unsupported trend parameter.');
	}
	const params = new URLSearchParams({
		slave_id: slaveId,
		parameter,
		hours: TREND_HOURS,
	});
	const response = await api.get(
		`${API_URLS.WATER_MONITORING_TREND}?${params}`,
		{ signal }
	);
	if (response?.success === false || !Array.isArray(response?.data?.data)) {
		throw new Error('Invalid machine trend response.');
	}
	return {
		points: response.data.data.map(({ timestamp, value }) => ({
			timestamp,
			value: numericReading(value),
		})),
		meta: response.meta ?? {},
	};
}
