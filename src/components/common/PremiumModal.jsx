import { Close, LogoutOutlined } from '@mui/icons-material';
import {
	Dialog,
	DialogTitle,
	DialogContent,
	DialogActions,
	Button,
	Typography,
	Box,
	IconButton,
	Zoom,
	CircularProgress,
} from '@mui/material';
import { styled } from '@mui/material/styles';
import { useEffect, useState } from 'react';

import ResponsiveTextWrapper from './ResponsiveTextWrapper';

const StyledDialog = styled(Dialog)(({ theme }) => ({
	'& .MuiDialog-paper': {
		borderRadius: '16px',
		backgroundColor: theme.palette.background.paper,
		color: theme.palette.text.primary,
		overflow: 'hidden',
		boxShadow: '0 24px 80px rgba(15, 23, 42, 0.24)',
	},
}));

const PremiumModal = ({
	open,
	onClose,
	title,
	// Optional second line under the title; also switches the header to the
	// larger, tinted "detail" style (used by the AHU control dialog).
	subtitle,
	// Breakpoint key ('xs' | 'sm' | ...) or a pixel width for the paper.
	maxWidth,
	content,
	onConfirm,
	confirmText = 'Confirm',
	cancelText = 'Cancel',
	children,
	type = 'default',
	loading = false,
}) => {
	const isLogout = type === 'logout';
	const isChart = type === 'chart';
	const finalTitle = isLogout ? title || 'Confirm Logout' : title;
	const finalConfirmText = isLogout
		? confirmText === 'Confirm'
			? 'Logout'
			: confirmText
		: confirmText;

	// Heavy content (e.g. ApexCharts) is only rendered once `onEntered`
	// fires, i.e. after the open transition has finished, so its
	// synchronous chart draw never competes with the CSS animation for
	// main-thread time and the open animation stays smooth. Once mounted,
	// later content updates (e.g. switching a trend tab while the modal
	// stays open) still flow through.
	//
	// On close, `shouldRenderContent` drops to `false` the instant `open`
	// does, unmounting the heavy content immediately rather than keeping it
	// in the DOM through the exit transition, so the closing dialog has
	// nothing expensive left to paint/layout while it fades out.
	// `renderedChildren` itself is only cleared on `onExited` so a
	// fast re-open doesn't show a blank flash before content re-mounts.
	const [renderedChildren, setRenderedChildren] = useState(null);
	const [hasEntered, setHasEntered] = useState(false);
	const shouldRenderContent = hasEntered && open;
	useEffect(() => {
		if (open && hasEntered) {
			setRenderedChildren(children);
		}
	}, [open, hasEntered, children]);

	return (
		<StyledDialog
			open={open}
			onClose={loading ? undefined : onClose}
			maxWidth={
				typeof maxWidth === 'string'
					? maxWidth
					: isLogout
					  ? 'xs'
					  : isChart
					    ? 'lg'
					    : 'sm'
			}
			fullWidth
			TransitionComponent={Zoom}
			transitionDuration={{ enter: 220, exit: 160 }}
			PaperProps={{
				sx: isChart
					? {
							width: { xs: 'calc(100% - 16px)', sm: 'calc(100% - 48px)' },
							maxHeight: '90vh',
							m: { xs: 1, sm: 3 },
					  }
					: typeof maxWidth === 'number'
					  ? { maxWidth }
					  : undefined,
			}}
			TransitionProps={{
				onEntered: () => {
					setHasEntered(true);
					setRenderedChildren(children);
				},
				onExited: () => {
					setHasEntered(false);
					setRenderedChildren(null);
				},
			}}
		>
			<DialogTitle
				sx={{
					display: 'flex',
					justifyContent: 'space-between',
					alignItems: 'center',
					fontWeight: 'bold',
					borderBottom: isLogout ? 'none' : '1px solid',
					borderColor: isLogout ? 'transparent' : 'divider',
					pt: isLogout ? 3 : isChart ? 1.25 : subtitle ? 2.5 : 1.5,
					pb: isChart ? 1.25 : subtitle ? 2 : 1,
					pr: isChart ? 1.25 : subtitle ? 2 : 1.5,
					pl: isLogout ? 3 : isChart ? 2 : subtitle ? 3 : 2.5,
					gap: 1,
					...(subtitle && { backgroundColor: 'surface.muted' }),
				}}
			>
				<Box
					display="flex"
					alignItems="center"
					gap={1.5}
					width="calc(100% - 40px)"
				>
					{isLogout && (
						<LogoutOutlined sx={{ color: 'error.main', fontSize: '22px' }} />
					)}
					<Box sx={{ width: '100%' }}>
						{subtitle ? (
							<>
								<Typography
									component="h2"
									sx={{ fontWeight: 800, fontSize: '22px', lineHeight: 1.25 }}
								>
									{finalTitle}
								</Typography>
								<Typography
									sx={{
										mt: 0.75,
										fontSize: '12.5px',
										color: 'text.secondary',
									}}
								>
									{subtitle}
								</Typography>
							</>
						) : (
							<ResponsiveTextWrapper
								fontWeight="bold"
								fontSize={isLogout ? '18px' : '16px'}
								component="span"
								value={finalTitle}
							/>
						)}
					</Box>
				</Box>

				{onClose && (
					<IconButton
						aria-label="close"
						onClick={onClose}
						disabled={loading}
						disableRipple
						disableFocusRipple
						sx={{
							position: isLogout ? 'absolute' : 'static',
							right: isLogout ? 12 : 'auto',
							top: isLogout ? 12 : 'auto',
							color: 'text.secondary',
							boxShadow: 'none',
							outline: 'none',
							'&:hover': { color: 'text.primary' },
							'&:focus': { boxShadow: 'none', outline: 'none' },
							'&:active': { boxShadow: 'none', outline: 'none' },
							'&.Mui-focusVisible': { boxShadow: 'none', outline: 'none' },
						}}
					>
						<Close />
					</IconButton>
				)}
			</DialogTitle>
			<DialogContent
				sx={{
					'&.MuiDialogContent-root': {
						p: isChart ? { xs: 1, sm: 2 } : 3,
						pt: isLogout ? 1 : isChart ? { xs: 1, sm: 1.5 } : 2,
						pl: isLogout ? 3 : isChart ? { xs: 1, sm: 2 } : '24px',
						overflow: isChart ? 'hidden' : 'auto',
					},
				}}
			>
				{shouldRenderContent && renderedChildren ? (
					renderedChildren
				) : (
					<Box sx={{ textAlign: 'left', py: 0 }}>
						<Typography
							variant="body2"
							sx={{
								color: 'text.secondary',
								fontSize: '14px',
								lineHeight: 1.6,
							}}
						>
							{content ||
								(isLogout &&
									'Are you sure you want to log out of your session? You will need to re-enter your credentials to access your dashboard.')}
						</Typography>
					</Box>
				)}
			</DialogContent>
			{(cancelText || finalConfirmText) && (
				<DialogActions
					sx={{
						justifyContent: 'end',
						p: 2.5,
						pt: isLogout ? 1.5 : 1,
						borderTop: '1px solid',
						borderColor: 'divider',
						gap: 1.5,
					}}
				>
					{cancelText && (
						<Button
							disableElevation
							onClick={onClose}
							disabled={loading}
							variant="text"
							sx={{
								px: 2.5,
								height: '40px',
								fontWeight: 600,
								color: 'text.secondary',
								textTransform: 'none',
								borderRadius: '8px',
								'&:hover': {
									backgroundColor: 'surface.muted',
									color: 'text.primary',
								},
							}}
						>
							{cancelText}
						</Button>
					)}

					{finalConfirmText && (
						<Button
							disableElevation
							onClick={onConfirm}
							disabled={loading}
							variant="contained"
							sx={{
								px: 3,
								height: '40px',
								gap: 1,
								fontWeight: 600,
								textTransform: 'none',
								borderRadius: '8px',
								backgroundColor: isLogout ? 'error.main' : 'secondary.main',
								color: isLogout
									? 'primary.contrastText'
									: 'secondary.contrastText',
								'&:hover': {
									backgroundColor: isLogout
										? 'brand.dangerHover'
										: 'secondary.dark',
								},
							}}
						>
							{loading ? (
								<>
									<CircularProgress size={17} thickness={5} color="inherit" />
									Logging out…
								</>
							) : (
								finalConfirmText
							)}
						</Button>
					)}
				</DialogActions>
			)}
		</StyledDialog>
	);
};

export default PremiumModal;
