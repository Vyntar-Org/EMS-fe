import {
	AutorenewRounded,
	CloseRounded,
	StopRounded,
	WarningRounded,
} from '@mui/icons-material';
import {
	Box,
	CircularProgress,
	ClickAwayListener,
	IconButton,
	Paper,
	Popper,
	Tooltip,
	Typography,
} from '@mui/material';
import { useQuery } from '@tanstack/react-query';
import { useEffect, useId, useRef, useState } from 'react';

import { commandErrorMessage } from '../../OHT/motorOperation';
import {
	getWaterMotorStatus,
	motorControlReason,
} from '../../OHT/useOHTMotorCommand';

import InlineControlStatus from './InlineControlStatus';

// checked is controlled exclusively by telemetry, never by user intent or ACKs.
export default function OHTMotorControl({
	machine,
	scope,
	state,
	title,
	preview,
	control,
	controlTypePending,
	inline,
	failed,
	onRequest,
}) {
	const [failureAnchor, setFailureAnchor] = useState(null);
	const hoverTimeout = useRef(null);
	useEffect(() => () => clearTimeout(hoverTimeout.current), []);
	const failureId = useId();
	const waiting = Boolean(
		control?.dialog &&
			!control.dialog.severity &&
			String(control.dialog.slaveId) === String(machine.slave_id)
	);
	const updating = waiting || Boolean(inline);
	const progressLabel = 'Inprogress';
	const eligibilityReason = motorControlReason(machine, state, {
		unavailable: preview || !control || !onRequest,
		locked: control?.locked || controlTypePending,
		failed,
		blockedReason: control?.blockedReason,
	});
	const reason =
		(updating && progressLabel) ||
		eligibilityReason ||
		(state.mode === 'Manual'
			? 'This motor is in Manual mode. Remote ON/OFF control is disabled.'
			: '');
	const canControlMotor = !reason;
	const controlHint =
		reason ||
		(machine.control_type === null
			? 'The device has not reported its control type.'
			: '');
	const lastCommand = machine.last_command;
	const lastCommandId = lastCommand?.id ?? lastCommand?.command_id;
	const hasLastCommandId =
		lastCommandId !== undefined && lastCommandId !== null;
	const statusCommand = control?.command;
	const matchingStatusFailure =
		hasLastCommandId &&
		String(lastCommandId) === String(statusCommand?.id) &&
		statusCommand?.status === 'FAILED';
	const reportedFailure =
		String(lastCommand?.status ?? '')
			.trim()
			.toUpperCase() === 'FAILED';
	const hasFailedCommand = reportedFailure || matchingStatusFailure;
	const reportedError = reportedFailure ? commandErrorMessage(lastCommand) : '';
	const observedError = matchingStatusFailure
		? commandErrorMessage(statusCommand)
		: '';
	// Some list responses report a failed status without its error details.
	const failedStatus = useQuery({
		queryKey: [
			'water-monitor',
			scope,
			'failed-command-details',
			machine.device_uid,
			lastCommandId,
		],
		queryFn: ({ signal }) =>
			getWaterMotorStatus({
				commandId: lastCommandId,
				deviceUid: machine.device_uid,
				signal,
			}),
		enabled: Boolean(
			scope &&
				machine.device_uid &&
				hasFailedCommand &&
				!preview &&
				hasLastCommandId &&
				!reportedError &&
				!observedError
		),
		staleTime: Infinity,
		retry: false,
		refetchOnWindowFocus: false,
	});
	const commandError =
		reportedError ||
		observedError ||
		(failedStatus.data?.status === 'FAILED'
			? commandErrorMessage(failedStatus.data)
			: '');
	const commandValue = String(
		lastCommand?.command ??
			(matchingStatusFailure ? statusCommand?.command : undefined) ??
			failedStatus.data?.command ??
			(hasLastCommandId &&
			String(control?.dialog?.commandId) === String(lastCommandId)
				? control.dialog.action
				: undefined) ??
			''
	)
		.trim()
		.toUpperCase();
	const commandVerb = ['1', 'ON'].includes(commandValue)
		? 'start'
		: ['0', 'OFF'].includes(commandValue)
		  ? 'stop'
		  : null;
	const failureTitle = commandVerb
		? `Motor ${commandVerb === 'start' ? 'Start' : 'Stop'} Failure`
		: 'Motor Command Failed';
	const failureMessage = commandVerb
		? `The motor failed to ${commandVerb} after receiving the ${
				commandVerb === 'start' ? 'ON' : 'OFF'
		  } command. Please inspect the motor and control system.`
		: commandError || 'Please inspect the motor and control system.';
	const failureOpen = Boolean(
		hasFailedCommand &&
			failureAnchor &&
			failureAnchor.commandId === lastCommandId
	);
	function showFailure(event, pinned) {
		clearTimeout(hoverTimeout.current);
		const element = event.currentTarget.parentElement;
		setFailureAnchor((previous) =>
			previous?.pinned && !pinned
				? previous
				: { element, commandId: lastCommandId, pinned }
		);
	}
	function scheduleFailureClose() {
		clearTimeout(hoverTimeout.current);
		hoverTimeout.current = setTimeout(() => {
			setFailureAnchor((previous) => (previous?.pinned ? previous : null));
		}, 150);
	}
	function dismissFailure(event) {
		if (event.type === 'keydown' && event.key !== 'Escape') {
			return;
		}
		clearTimeout(hoverTimeout.current);
		setFailureAnchor(null);
		if (event.type === 'keydown' || event.type === 'click') {
			failureAnchor?.element.querySelector('button[aria-haspopup]')?.focus();
		}
	}
	const isRunning = state.motor === 'Running';
	const feedback = updating
		? progressLabel
		: state.motor === 'Stopped'
		  ? 'Stop'
		  : state.motor;
	const motorColor = {
		Running: '#16A34A',
		Stopped: '#DC2626',
		Unknown: '#64748B',
	}[state.motor];
	const label = isRunning
		? 'ON'
		: state.motor === 'Stopped'
		  ? 'OFF'
		  : 'Unknown';
	return (
		<Box
			data-water-ui={`motor-control motor-user-control control-${state.motor.toLowerCase()}`}
			data-control-enabled={canControlMotor || undefined}
		>
			<Box data-water-ui="motor-feedback">
				<svg
					data-water-ui={`control-motor ${
						isRunning && !updating ? 'control-motor-active' : ''
					}`}
					viewBox="0 0 64 48"
					style={{ color: updating ? 'inherit' : motorColor }}
					aria-hidden="true"
				>
					<path
						d="M7 36h45v5H7zM15 10h30v27H15z"
						fill="currentColor"
						opacity=".16"
					/>
					<rect
						x="13"
						y="12"
						width="34"
						height="23"
						rx="5"
						fill="currentColor"
						opacity=".75"
					/>
					<path
						d="M23 16v15m6-15v15m6-15v15m6-15v15"
						stroke="white"
						strokeOpacity=".6"
						strokeWidth="2"
					/>
					<path d="M25 6h13v7H25zM47 20h10v7H47z" fill="currentColor" />
					<circle
						cx="14"
						cy="24"
						r="11"
						fill="#e5edf3"
						stroke="currentColor"
						strokeWidth="2"
					/>
					<g data-water-ui="control-rotor">
						<path
							d="M14 16v16M6 24h16m-14-6 12 12m-12 0 12-12"
							stroke="currentColor"
							strokeWidth="2"
						/>
					</g>
					<circle cx="14" cy="24" r="3" fill="currentColor" />
				</svg>
				<Box>
					<Typography data-water-ui="status-label">Motor Run Status</Typography>
					<span
						role={updating ? 'status' : undefined}
						data-water-ui={`motor-status motor-${
							updating ? 'updating' : state.motor.toLowerCase()
						}${preview ? ' motor-preview' : ''}`}
					>
						{!updating && state.motor === 'Stopped' ? (
							<StopRounded />
						) : (
							<AutorenewRounded />
						)}
						{feedback}
						{preview && isRunning && !updating && (
							<span data-water-ui="status-demo">Demo</span>
						)}
					</span>
				</Box>
			</Box>
			<Box data-water-ui="motor-command">
				<Box>
					<Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
						<Typography data-water-ui="status-label">
							<InlineControlStatus
								loading={inline?.loading}
								message={progressLabel}
							>
								Motor Control
							</InlineControlStatus>
						</Typography>
						{waiting && (
							<CircularProgress
								size={14}
								color="info"
								aria-label="Awaiting motor confirmation"
								sx={{
									'@media (prefers-reduced-motion: reduce)': {
										animation: 'none',
										'& circle': { animation: 'none' },
									},
								}}
							/>
						)}
					</Box>
				</Box>
				<Tooltip
					title={failureOpen ? '' : controlHint}
					describeChild
					placement="top"
					slotProps={{
						tooltip: {
							sx: { borderRadius: 2, boxShadow: 3, fontSize: '0.75rem' },
						},
					}}
				>
					<span
						data-water-ui={`toggle-target motor-state-toggle${
							canControlMotor ? ' toggle-enabled' : ''
						}`}
						tabIndex={canControlMotor ? undefined : 0}
						role="group"
						aria-label={`${title}: Motor control ${label}. ${reason}${
							hasFailedCommand ? ' Motor Command Failed.' : ''
						}`}
					>
						{hasFailedCommand && (
							<IconButton
								aria-label={`Show ${failureTitle.toLowerCase()} details`}
								aria-haspopup="dialog"
								aria-expanded={failureOpen}
								aria-controls={failureOpen ? failureId : undefined}
								onMouseEnter={(event) => showFailure(event, false)}
								onMouseLeave={scheduleFailureClose}
								onClick={(event) => showFailure(event, true)}
								onKeyDown={dismissFailure}
								sx={{
									p: 0.5,
									color: '#ffb900',
									flexShrink: 0,
								}}
							>
								<WarningRounded sx={{ fontSize: 20 }} />
							</IconButton>
						)}
						<Box
							component="button"
							type="button"
							role="switch"
							aria-checked={isRunning}
							aria-label={`${title} motor control (reported: ${label})${
								hasFailedCommand ? '. Motor Command Failed.' : ''
							}`}
							disabled={!canControlMotor}
							onClick={() => onRequest(machine, isRunning ? 0 : 1)}
							sx={{
								display: 'inline-flex',
								flexDirection: isRunning ? 'row-reverse' : 'row',
								alignItems: 'center',
								boxSizing: 'border-box',
								position: 'relative',
								width: 68,
								height: 32,
								p: '3px',
								border: 0,
								borderRadius: 999,
								bgcolor: canControlMotor ? motorColor : '#64748B',
								color: '#fff',
								cursor: canControlMotor ? 'pointer' : 'not-allowed',
								'&::before': {
									content: '""',
									position: 'absolute',
									inset: '-6px 0',
								},
								'&:disabled': { pointerEvents: 'none' },
								'&:focus-visible': {
									outline: '2px solid',
									outlineColor: 'info.main',
									outlineOffset: 2,
								},
							}}
						>
							<Box
								component="span"
								aria-hidden="true"
								sx={{
									width: 26,
									height: 26,
									flexShrink: 0,
									borderRadius: '50%',
									background: 'linear-gradient(145deg, #fff, #e9edf2)',
									boxShadow: '0 1px 4px rgba(15, 23, 42, 0.36)',
								}}
							/>
							<Box
								component="span"
								aria-hidden="true"
								sx={{
									flex: 1,
									fontSize: '0.65rem',
									fontWeight: 800,
									lineHeight: 1,
									textAlign: 'center',
								}}
							>
								{label === 'Unknown' ? '?' : label}
							</Box>
						</Box>
					</span>
				</Tooltip>
				<Popper
					open={failureOpen}
					anchorEl={failureAnchor?.element}
					placement="top-end"
					modifiers={[
						{ name: 'offset', options: { offset: [0, 6] } },
						{ name: 'preventOverflow', options: { padding: 8 } },
					]}
					sx={{ zIndex: (theme) => theme.zIndex.tooltip }}
				>
					<ClickAwayListener
						onClickAway={(event) => {
							if (!failureAnchor?.element.contains(event.target)) {
								setFailureAnchor(null);
							}
						}}
					>
						<Paper
							id={failureId}
							role="dialog"
							aria-labelledby={`${failureId}-title`}
							aria-describedby={`${failureId}-description`}
							onMouseEnter={() => clearTimeout(hoverTimeout.current)}
							onMouseLeave={scheduleFailureClose}
							onKeyDown={dismissFailure}
							sx={{
								width: 300,
								maxWidth: 'calc(100vw - 16px)',
								px: 1.25,
								py: 0.75,
								border: '1px solid #555',
								borderRadius: '12px',
								background: 'linear-gradient(135deg, #222, #171717)',
								color: '#fff',
								boxShadow: '0 3px 10px #0005',
							}}
						>
							<Box display="flex" alignItems="stretch" gap={1.25}>
								<Box
									display="flex"
									alignItems="center"
									pr={1.25}
									sx={{ borderRight: '1px solid #fff' }}
								>
									<WarningRounded sx={{ color: '#ffc400', fontSize: 26 }} />
								</Box>
								<Box flex={1} minWidth={0} sx={{ overflowWrap: 'anywhere' }}>
									<Typography
										id={`${failureId}-title`}
										fontWeight={800}
										color="#ffc400"
										lineHeight={1.15}
										sx={{ fontSize: 14 }}
									>
										{failureTitle}
									</Typography>
									<Typography
										id={`${failureId}-description`}
										variant="body2"
										fontSize={12}
										lineHeight={1.2}
										mt={0.25}
									>
										{failureMessage}
									</Typography>
								</Box>
								<IconButton
									aria-label="Close motor failure details"
									size="small"
									onClick={dismissFailure}
									sx={{
										alignSelf: 'flex-start',
										color: '#fff',
										bgcolor: '#ffffff33',
										'&:hover, &:focus-visible': { bgcolor: '#ffffff55' },
									}}
								>
									<CloseRounded sx={{ fontSize: 16 }} />
								</IconButton>
							</Box>
							<Box
								display="flex"
								justifyContent="center"
								mt={0.75}
								pt={0.5}
								sx={{ borderTop: '1px solid #fff' }}
							>
								<Typography
									variant="body2"
									fontSize={12}
									fontWeight={800}
									display="flex"
									alignItems="center"
									gap={0.75}
									px={1.5}
									py={0.25}
									sx={{ bgcolor: '#d90416', borderRadius: 999 }}
								>
									<WarningRounded fontSize="small" />
									On-site inspection required.
								</Typography>
							</Box>
						</Paper>
					</ClickAwayListener>
				</Popper>
			</Box>
		</Box>
	);
}
