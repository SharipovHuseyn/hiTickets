<script lang="ts">
	import MenuButton from './MenuButton.svelte';
	import LanguageSelector from './LanguageSelector.svelte';
	import ThemeToggle from './ThemeToggle.svelte';

	interface MainHeaderProps {
		/**
		 * Additional CSS classes
		 */
		class?: string;
		/**
		 * Current theme mode
		 */
		theme?: 'dark' | 'light';
		/**
		 * Current currency code
		 */
		currency?: string;
		/**
		 * Menu button click handler
		 */
		onMenuClick?: () => void;
		/**
		 * Language selector click handler
		 */
		onLanguageClick?: () => void;
		/**
		 * Theme toggle click handler
		 */
		onThemeClick?: () => void;
	}

	let {
		class: className = '',
		theme = 'light',
		currency = 'RUB',
		onMenuClick,
		onLanguageClick,
		onThemeClick
	}: MainHeaderProps = $props();
</script>

<header class="main-header {className}">
	<div class="header-container">
		<!-- Logo -->
		<div class="logo">
			<a href="/" aria-label="На главную">LOGO</a>
		</div>

		<!-- Right section with controls -->
		<div class="header-controls">
			<!-- Desktop navigation (hidden on mobile/tablet) -->
			<nav class="desktop-nav">
				<a href="/how-to-get" class="nav-link">Как добраться?</a>
				<a href="/flights" class="nav-link active">
					<svg
						width="16"
						height="16"
						viewBox="0 0 16 16"
						fill="none"
						xmlns="http://www.w3.org/2000/svg"
						class="nav-icon"
					>
						<path
							d="M14 5.33333L9.33333 10L14 14.6667M2 5.33333L6.66667 10L2 14.6667"
							stroke="currentColor"
							stroke-width="1.5"
							stroke-linecap="round"
							stroke-linejoin="round"
						/>
					</svg>
					Авиабилеты
				</a>
				<a href="/hotels" class="nav-link">Отели</a>
				<a href="/trains" class="nav-link">Ж/д билеты</a>
			</nav>

			<!-- Right controls block -->
			<div class="right-block">
				<LanguageSelector {currency} onclick={onLanguageClick} />
				<ThemeToggle {theme} onclick={onThemeClick} />
			</div>

			<!-- Menu button -->
			<MenuButton showLabel={true} onclick={onMenuClick} class="menu-btn-desktop" />
			<MenuButton showLabel={false} onclick={onMenuClick} class="menu-btn-mobile" />
		</div>
	</div>
</header>

<style>
	.main-header {
		width: 100%;
		border-bottom: 1px solid rgba(255, 255, 255, 0.2);
		background: transparent;
	}

	.header-container {
		display: flex;
		align-items: center;
		justify-content: space-between;
		height: 70px;
		max-width: 100%;
		margin: 0 auto;
		padding: 0 16px;
	}

	/* Logo */
	.logo a {
		font-family: var(--default-font-family);
		font-size: 29px;
		font-weight: 600;
		line-height: 1.4;
		color: var(--color-white);
		text-decoration: none;
		text-align: center;
	}

	/* Header controls */
	.header-controls {
		display: flex;
		align-items: center;
		gap: 21px;
	}

	/* Desktop navigation - hidden on mobile and tablet */
	.desktop-nav {
		display: none;
	}

	.nav-link {
		display: flex;
		align-items: center;
		gap: 9px;
		padding: 9px 16px;
		border: 1px solid rgba(255, 255, 255, 0.2);
		border-radius: var(--radius-default);
		font-family: var(--default-font-family);
		font-size: 16px;
		font-weight: 400;
		line-height: 1.4;
		color: var(--color-white);
		text-decoration: none;
		text-align: center;
		transition: all 0.2s ease;
		white-space: nowrap;
	}

	.nav-link:hover {
		background: rgba(255, 255, 255, 0.1);
		border-color: rgba(255, 255, 255, 0.3);
		color: var(--color-white);
	}

	.nav-link.active {
		background: rgba(255, 255, 255, 0.17);
		backdrop-filter: blur(3px);
	}

	.nav-icon {
		width: 16px;
		height: 16px;
	}

	/* Right block */
	.right-block {
		display: flex;
		align-items: center;
		gap: 8px;
	}

	/* Menu button visibility */
	.menu-btn-desktop {
		display: none;
	}

	.menu-btn-mobile {
		display: flex;
	}

	/* Tablet breakpoint (768px) */
	@media (min-width: 768px) {
		.header-container {
			height: 95px;
			padding: 0 20px;
		}

		.logo a {
			font-size: 34px;
		}

		.header-controls {
			gap: 21px;
		}

		.menu-btn-desktop {
			display: flex;
		}

		.menu-btn-mobile {
			display: none;
		}
	}

	/* Desktop breakpoint (1600px) */
	@media (min-width: 1600px) {
		.header-container {
			max-width: 1600px;
			padding: 0 200px;
		}

		.desktop-nav {
			display: flex;
			align-items: center;
			gap: 10px;
		}

		.header-controls {
			gap: 52px;
		}
	}
</style>
