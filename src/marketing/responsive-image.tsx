import type {ComponentProps} from 'react';
import variants from './content/image-variants.json';

/** Static derivatives need no paid image binding and preserve original src/alt/layout semantics. */
export function ResponsiveImage(props: ComponentProps<'img'>) {
  const images = typeof props.src === 'string' ? variants[props.src as keyof typeof variants] : undefined;
  const width = Number(props.width);
  const sizes = props.sizes || (width > 0 && width <= 128 ? `${width}px` : '(max-width: 760px) 100vw, (max-width: 1280px) 70vw, 960px');
  // eslint-disable-next-line @next/next/no-img-element -- responsive copies, dimensions and original fallback are supplied here
  return <img {...props} alt={props.alt ?? ''} srcSet={props.srcSet || images?.map(image => `${image.src} ${image.width}w`).join(', ')} sizes={images ? sizes : props.sizes}/>;
}
