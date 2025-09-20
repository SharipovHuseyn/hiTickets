<script lang="ts">
  import './button.css';

  interface Props {
    /** Is this the principal call to action on the page? */
    primary?: boolean;
    /** What background color to use */
    backgroundColor?: string;
    /** How large should the button be? */
    size?: 'small' | 'medium' | 'large';
    /** Button contents */
    label: string;
    /** The onclick event handler */
    onclick?: () => void;
  }

  const { primary = false, backgroundColor, size = 'medium', label, ...props }: Props = $props();
  
  let mode = $derived(primary ? 'storybook-button--primary' : 'storybook-button--secondary');
  let style = $derived(backgroundColor ? `background-color: ${backgroundColor}` : '');
</script>

<!-- class={['storybook-button', `storybook-button--${size}`, mode].join(' ')} -->
<button
  type="button"
  class="bg-amber-500 text-black p-4 border rounded-lg border-amber-500 hover:bg-amber-600 hover:text-white hover:border-black "
  {style}
  {...props}
>
  {label}
</button>
