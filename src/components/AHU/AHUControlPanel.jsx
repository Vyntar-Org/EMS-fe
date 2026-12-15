import {
	AddRounded,
	CheckCircleRounded,
	CheckRounded,
	ErrorRounded,
	HourglassTopRounded,
	RemoveRounded,
} from '@mui/icons-material';
import {
	Alert,
	Box,
	Button,
	ButtonBase,
	CircularProgress,
	InputBase,
	Stack,
	Typography,
} from '@mui/material';
import { useCallback, useEffect, useRef, useState } from 'react';

import { getAhuErrorMessage } from '../../constants/ahuLogs';
import {
	AHU_COMMAND_POLL_CAP_MS,
	AHU_COMMAND_POLL_MS,
	AHU_SETPOINT_MAX,
	ahuModeToCommand,
	ahuStatusToCommand,
	formatAhuTimestamp,
	getAhuCommandRequestedAt,
	isAhuCommandInFlight,
	isAhuCommandStale,
} from '../../helpers/ahu';
import { api } from '../../helpers/api';
import { API_URLS } from '../../helpers/apiUrls';

// Panel phases. Controls are only enabled in `idle`, `acked` and `failed`.
const PHASE = {
	CHECKING: 'checking', // looking for a command already in flight
	IDLE: 'idle',
	SUBMITTING: 'submitting',
	IN_FLIGHT: 'in_flight', // PENDING / PUBLISHED, polling
	STALLED: 'stalled', // no ACK within the polling cap: tell the user, then close
	ACKED: 'acked',
	FAILED: 'failed', // FAILED / TIMED_OUT, or the POST itself failed
	FORBIDDEN: 'forbidden',
};

const getInitialForm = (machine) => ({
	mode: machine?.ahu_mode ?? null,
	vfd: machine?.ahu_status ?? null,
	setpoint:
		machine?.set_temperature === null || machine?.set_temperature === undefined
			? ''
			: String(machine.set_temperature),
});

const getCommand = (response) => response?.data?.command ?? null;

const SETPOINT_STEP = 1;

// After the device acknowledges, the dialog closes itself after this delay.
const AUTO_CLOSE_MS = 2000;

// With no ACK in time, the "try again" notice stays up this long before close.
const STALLED_CLOSE_MS = 3000;

// The stepper moves in whole degrees: a fractional value (e.g. 24.5) snaps to
// the next whole number in the direction pressed (25 on +, 24 on -).
const stepUp = (value) => Math.floor(value) + SETPOINT_STEP;
const stepDown = (value) => Math.ceil(value) - SETPOINT_STEP;

const ControlField = ({ label, labelId, children }) => (
	<Box>
		<Typography
			id={labelId}
			sx={{
				mb: 1,
				fontSize: '0.95rem',
				fontWeight: 700,
				color: 'text.primary',
			}}
		>
			{label}
		</Typography>
		{children}
	</Box>
);

// Two side-by-side option buttons; the selected one is tinted with a check.
const OptionGroup = ({ labelId, options, value, disabled, onChange }) => (
	<Box
		role="radiogroup"
		aria-labelledby={labelId}
		sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1.25 }}
	>
		{options.map((option) => {
			const selected = value === option.value;
			return (
				<ButtonBase
					key={option.value}
					role="radio"
					aria-checked={selected}
					disabled={disabled}
					onClick={() => onChange(option.value)}
					sx={{
						height: 46,
						gap: 0.75,
						borderRadius: '10px',
						border: '1px solid',
						borderColor: selected ? 'control.main' : 'divider',
						backgroundColor: selected ? 'control.tint' : 'background.paper',
						color: selected ? 'control.main' : 'text.primary',
						fontSize: '0.95rem',
						fontWeight: selected ? 700 : 500,
						transition: 'background-color 120ms, border-color 120ms',
						'&:hover': {
							borderColor: selected ? 'control.main' : 'text.secondary',
						},
						'&.Mui-focusVisible': {
							outline: '2px solid',
							outlineColor: 'control.main',
							outlineOffset: 2,
						},
						'&.Mui-disabled': { opacity: 0.55 },
					}}
				>
					{selected && <CheckRounded sx={{ fontSize: 18 }} />}
					{option.label}
				</ButtonBase>
			);
		})}
	</Box>
);

const stepperButtonSx = {
	width: 52,
	alignSelf: 'stretch',
	backgroundColor: 'control.tint',
	color: 'text.primary',
	'&:hover': { color: 'control.main' },
	'&.Mui-focusVisible': {
		outline: '2px solid',
		outlineColor: 'control.main',
		outlineOffset: -2,
	},
	'&.Mui-disabled': { color: 'text.disabled' },
};

const SetpointStepper = ({
	labelId,
	value,
	number,
	disabled,
	error,
	onChange,
}) => {
	const canStep = !disabled && number !== null && Number.isFinite(number);
	return (
		<Box
			sx={{
				display: 'flex',
				alignItems: 'center',
				height: 52,
				overflow: 'hidden',
				borderRadius: '10px',
				border: '1px solid',
				borderColor: error ? 'error.main' : 'divider',
				opacity: disabled ? 0.55 : 1,
			}}
		>
			<ButtonBase
				aria-label="Decrease setpoint"
				disabled={!canStep}
				onClick={() => onChange(String(stepDown(number)))}
				sx={stepperButtonSx}
			>
				<RemoveRounded />
			</ButtonBase>
			<InputBase
				type="number"
				value={value}
				disabled={disabled}
				placeholder="-"
				onChange={(event) => onChange(event.target.value)}
				inputProps={{
					'aria-labelledby': labelId,
					step: SETPOINT_STEP,
					max: AHU_SETPOINT_MAX,
				}}
				sx={{
					flex: 1,
					'& input': {
						textAlign: 'center',
						fontSize: '1.4rem',
						fontWeight: 800,
						MozAppearance: 'textfield',
					},
					'& input::-webkit-outer-spin-button, & input::-webkit-inner-spin-button':
						{ WebkitAppearance: 'none', margin: 0 },
				}}
			/>
			<ButtonBase
				aria-label="Increase setpoint"
				disabled={!canStep || stepUp(number) > AHU_SETPOINT_MAX}
				onClick={() => onChange(String(stepUp(number)))}
				sx={stepperButtonSx}
			>
				<AddRounded />
			</ButtonBase>
		</Box>
	);
};

const StatusBanner = ({ phase, command, message, autoClosing }) => {
	if (phase === PHASE.CHECKING) {
		return (
			<Alert severity="info" icon={<CircularProgress size={18} />}>
				Checking for a command in progress...
			</Alert>
		);
	}
	if (phase === PHASE.SUBMITTING || phase === PHASE.IN_FLIGHT) {
		return (
			<Alert
				severity="info"
				icon={<CircularProgress size={18} />}
				sx={{ alignItems: 'center' }}
			>
				{command?.status === 'PUBLISHED'
					? 'Sending... waiting for the device to acknowledge.'
					: 'Command in progress. Controls unlock once the device responds.'}
			</Alert>
		);
	}
	if (phase === PHASE.STALLED) {
		return (
			<Alert severity="warning" icon={<HourglassTopRounded />}>
				Data is not acknowledged by the device. Please try again in a few
				seconds.
			</Alert>
		);
	}
	if (phase === PHASE.ACKED) {
		return (
			<Alert severity="success" icon={<CheckCircleRounded />}>
				Device acknowledged the command
				{command?.acked_at
					? ` at ${formatAhuTimestamp(command.acked_at, 'hh:mm:ss a')}`
					: ''}
				.{autoClosing ? ' Closing shortly...' : ''}
			</Alert>
		);
	}
	if (phase === PHASE.FAILED || phase === PHASE.FORBIDDEN) {
		return (
			<Alert severity="error" icon={<ErrorRounded />}>
				{message}
			</Alert>
		);
	}
	return null;
};

const AHUControlPanel = ({ machine, onAcked, onClose }) => {
	const deviceUid = machine?.device_uid;
	const [phase, setPhase] = useState(PHASE.CHECKING);
	const [command, setCommand] = useState(null);
	const [message, setMessage] = useState('');
	const [fieldError, setFieldError] = useState('');
	const [form, setForm] = useState(() => getInitialForm(machine));

	const pollTimerRef = useRef(null);
	const pollStartedAtRef = useRef(0);
	const mountedRef = useRef(true);
	const onAckedRef = useRef(onAcked);
	const onCloseRef = useRef(onClose);
	useEffect(() => {
		onAckedRef.current = onAcked;
		onCloseRef.current = onClose;
	}, [onAcked, onClose]);

	// Set on ACK; cleared if the user edits a control, so we never close the
	// dialog while they are preparing another command.
	const [autoClosing, setAutoClosing] = useState(false);
	useEffect(() => {
		if (phase !== PHASE.ACKED || !autoClosing) {
			return undefined;
		}
		const timer = setTimeout(() => onCloseRef.current?.(), AUTO_CLOSE_MS);
		return () => clearTimeout(timer);
	}, [phase, autoClosing]);

	useEffect(() => {
		if (phase !== PHASE.STALLED) {
			return undefined;
		}
		const timer = setTimeout(() => onCloseRef.current?.(), STALLED_CLOSE_MS);
		return () => clearTimeout(timer);
	}, [phase]);

	const updateForm = (field, value) => {
		setAutoClosing(false);
		setForm((prev) => ({ ...prev, [field]: value }));
	};

	const stopPolling = () => {
		clearTimeout(pollTimerRef.current);
		pollTimerRef.current = null;
	};

	const applyTerminal = useCallback((nextCommand) => {
		setCommand(nextCommand);
		if (nextCommand?.status === 'ACKED') {
			setPhase(PHASE.ACKED);
			setAutoClosing(true);
			onAckedRef.current?.(nextCommand);
			return;
		}
		setPhase(PHASE.FAILED);
		setMessage(
			nextCommand?.error_message ||
				(nextCommand?.status === 'TIMED_OUT'
					? 'The device did not acknowledge the command in time.'
					: 'The command could not be sent.')
		);
	}, []);

	const pollCommand = useCallback(
		(commandId) => {
			stopPolling();
			const tick = async () => {
				if (!mountedRef.current) {
					return;
				}
				if (Date.now() - pollStartedAtRef.current > AHU_COMMAND_POLL_CAP_MS) {
					setPhase(PHASE.STALLED);
					return;
				}
				try {
					const latest = getCommand(
						await api.get(API_URLS.AHU_COMMAND_STATUS({ commandId }))
					);
					if (!mountedRef.current) {
						return;
					}
					if (latest && !isAhuCommandInFlight(latest)) {
						applyTerminal(latest);
						return;
					}
					if (latest) {
						setCommand(latest);
					}
				} catch (error) {
					// A dropped request is retried on the next tick; the cap above
					// stops this from polling forever on a dead connection.
					console.error('AHU command status poll failed:', error);
				}
				if (mountedRef.current) {
					pollTimerRef.current = setTimeout(tick, AHU_COMMAND_POLL_MS);
				}
			};
			pollTimerRef.current = setTimeout(tick, AHU_COMMAND_POLL_MS);
		},
		[applyTerminal]
	);

	// `startedAt` anchors the 30s ACK window: now for a command just sent, the
	// command's own request time for one found already in flight.
	const trackCommand = useCallback(
		(nextCommand, startedAt = Date.now()) => {
			setCommand(nextCommand);
			if (isAhuCommandInFlight(nextCommand)) {
				setPhase(PHASE.IN_FLIGHT);
				pollStartedAtRef.current = startedAt;
				pollCommand(nextCommand.id);
			} else {
				applyTerminal(nextCommand);
			}
		},
		[applyTerminal, pollCommand]
	);

	// Look up the device's latest command, so a command already in flight
	// (from this or another session) locks the controls straight away.
	const checkDevice = useCallback(async () => {
		setPhase(PHASE.CHECKING);
		try {
			const latest = getCommand(
				await api.get(API_URLS.AHU_COMMAND_STATUS({ deviceUid }))
			);
			if (!mountedRef.current) {
				return;
			}
			// A stale command is left for the backend to supersede on the next SET.
			if (isAhuCommandInFlight(latest) && !isAhuCommandStale(latest)) {
				trackCommand(latest, getAhuCommandRequestedAt(latest) ?? Date.now());
			} else {
				setPhase(PHASE.IDLE);
			}
		} catch (error) {
			if (!mountedRef.current) {
				return;
			}
			if (error?.status === 403) {
				setPhase(PHASE.FORBIDDEN);
				setMessage('You are not authorized to control this device.');
				return;
			}
			// 404 = no command has ever been sent to this device.
			setPhase(PHASE.IDLE);
		}
	}, [deviceUid, trackCommand]);

	useEffect(() => {
		mountedRef.current = true;
		if (deviceUid) {
			checkDevice();
		} else {
			setPhase(PHASE.FORBIDDEN);
			setMessage(
				'This machine has no hardware ID, so it cannot be controlled.'
			);
		}
		return () => {
			mountedRef.current = false;
			stopPolling();
		};
	}, [checkDevice, deviceUid]);

	const setpointNumber = form.setpoint === '' ? null : Number(form.setpoint);
	const setpointNotNumber =
		form.setpoint !== '' && !Number.isFinite(setpointNumber);
	const setpointTooHigh =
		!setpointNotNumber &&
		setpointNumber !== null &&
		setpointNumber > AHU_SETPOINT_MAX;
	const setpointInvalid = setpointNotNumber || setpointTooHigh;
	const setpointHelperText = setpointNotNumber
		? 'Enter a valid temperature'
		: setpointTooHigh
		  ? `Maximum setpoint is ${AHU_SETPOINT_MAX} °C`
		  : `Maximum ${AHU_SETPOINT_MAX} °C`;

	const buildBody = () => {
		const body = { device_uid: deviceUid };
		const mode = ahuModeToCommand(form.mode);
		const vfd = ahuStatusToCommand(form.vfd);
		if (mode !== null) {
			body.ahu_mode = mode;
		}
		if (vfd !== null) {
			body.ahu_status = vfd;
		}
		if (setpointNumber !== null && Number.isFinite(setpointNumber)) {
			body.set_temperature = setpointNumber;
		}
		return body;
	};

	// An offline unit can't receive a command, so SET stays disabled until it
	// reconnects (the list re-polls, so this updates while the dialog is open).
	const isOffline = machine?.status === 'OFFLINE';

	const body = buildBody();
	const hasControlField = Object.keys(body).length > 1;

	const handleSubmit = async () => {
		if (isOffline || !hasControlField || setpointInvalid) {
			return;
		}
		setFieldError('');
		setMessage('');
		setPhase(PHASE.SUBMITTING);
		try {
			const response = await api.post(API_URLS.AHU_COMMAND_CONTROL, body);
			if (!mountedRef.current) {
				return;
			}
			const created = getCommand(response);
			if (!response?.success || !created) {
				throw { data: response };
			}
			trackCommand(created);
		} catch (error) {
			if (!mountedRef.current) {
				return;
			}
			const detail = getAhuErrorMessage(error, 'Unable to send the command.');
			switch (error?.status) {
				case 400:
					setFieldError(detail);
					setPhase(PHASE.IDLE);
					break;
				case 403:
					setMessage(detail);
					setPhase(PHASE.FORBIDDEN);
					break;
				case 409:
					// Another command is already in flight — follow that one.
					checkDevice();
					break;
				case 502:
					setMessage(
						`${detail} No command was sent, so it is safe to try again.`
					);
					setPhase(PHASE.FAILED);
					break;
				default:
					setMessage(detail);
					setPhase(PHASE.FAILED);
			}
		}
	};

	const controlsLocked = ![PHASE.IDLE, PHASE.ACKED, PHASE.FAILED].includes(
		phase
	);

	return (
		<Stack spacing={2.25}>
			{isOffline && phase !== PHASE.FORBIDDEN && (
				<Alert severity="warning">
					This unit is offline. Commands can be sent once it reconnects.
				</Alert>
			)}

			<StatusBanner
				phase={phase}
				command={command}
				message={message}
				autoClosing={autoClosing}
			/>

			<ControlField label="Operating mode" labelId="ahu-control-mode">
				<OptionGroup
					labelId="ahu-control-mode"
					options={[
						{ value: 'AUTO', label: 'Auto' },
						{ value: 'MANUAL', label: 'Manual' },
					]}
					value={form.mode}
					disabled={controlsLocked}
					onChange={(value) => updateForm('mode', value)}
				/>
			</ControlField>

			<ControlField label="AHU" labelId="ahu-control-vfd">
				<OptionGroup
					labelId="ahu-control-vfd"
					options={[
						{ value: 'ON', label: 'On' },
						{ value: 'OFF', label: 'Off' },
					]}
					value={form.vfd}
					disabled={controlsLocked}
					onChange={(value) => updateForm('vfd', value)}
				/>
			</ControlField>

			<ControlField
				label="Temperature setpoint (°C)"
				labelId="ahu-control-setpoint"
			>
				<SetpointStepper
					labelId="ahu-control-setpoint"
					value={form.setpoint}
					number={setpointNumber}
					disabled={controlsLocked}
					error={setpointInvalid}
					onChange={(value) => updateForm('setpoint', value)}
				/>
				<Typography
					sx={{
						mt: 0.75,
						fontSize: '0.75rem',
						color: setpointInvalid ? 'error.main' : 'text.secondary',
					}}
				>
					{setpointHelperText}
				</Typography>
			</ControlField>

			{fieldError && <Alert severity="error">{fieldError}</Alert>}

			<Stack direction="row" spacing={1.25} justifyContent="flex-end">
				<Button
					onClick={onClose}
					sx={{
						height: 44,
						px: 2,
						borderRadius: '10px',
						fontWeight: 700,
						color: 'text.primary',
						backgroundColor: 'surface.mutedBorder',
						'&:hover': { backgroundColor: 'divider' },
					}}
				>
					Close
				</Button>
				{phase === PHASE.STALLED ? null : (
					<Button
						variant="contained"
						disableElevation
						startIcon={
							phase === PHASE.SUBMITTING ? (
								<CircularProgress size={16} color="inherit" />
							) : null
						}
						disabled={
							isOffline || controlsLocked || !hasControlField || setpointInvalid
						}
						onClick={handleSubmit}
						sx={{
							height: 44,
							px: 2.5,
							borderRadius: '10px',
							fontWeight: 700,
							backgroundColor: 'control.main',
							color: 'control.contrastText',
							boxShadow: 'none',
							'&:hover': {
								backgroundColor: 'control.hover',
								boxShadow: 'none',
							},
						}}
					>
						{phase === PHASE.FAILED ? 'Retry' : 'SET'}
					</Button>
				)}
			</Stack>
		</Stack>
	);
};

export default AHUControlPanel;
