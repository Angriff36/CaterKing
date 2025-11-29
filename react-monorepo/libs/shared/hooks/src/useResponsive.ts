import { useState, useEffect } from 'react';

interface BreakpointConfig {
  mobile: number;
  tablet: number;
  desktop: number;
  wide: number;
}

interface ResponsiveValues<T> {
  mobile: T;
  tablet: T;
  desktop: T;
  wide?: T;
}

const defaultBreakpoints: BreakpointConfig = {
  mobile: 640,
  tablet: 1024,
  desktop: 1440,
  wide: 1920,
};

export const useResponsiveValue = <T>(
  values: ResponsiveValues<T>,
  breakpoints: BreakpointConfig = defaultBreakpoints
): T => {
  const [currentValue, setCurrentValue] = useState<T>(values.mobile);

  useEffect(() => {
    const updateValue = () => {
      const width = window.innerWidth;

      if (width >= breakpoints.wide && values.wide !== undefined) {
        setCurrentValue(values.wide);
      } else if (width >= breakpoints.desktop) {
        setCurrentValue(values.desktop);
      } else if (width >= breakpoints.tablet) {
        setCurrentValue(values.tablet);
      } else {
        setCurrentValue(values.mobile);
      }
    };

    // Set initial value
    updateValue();

    // Add resize listener
    window.addEventListener('resize', updateValue);

    // Cleanup
    return () => window.removeEventListener('resize', updateValue);
  }, [values, breakpoints]);

  return currentValue;
};

export const useBreakpoint = (
  breakpoints: BreakpointConfig = defaultBreakpoints
) => {
  const [currentBreakpoint, setCurrentBreakpoint] = useState<
    'mobile' | 'tablet' | 'desktop' | 'wide'
  >('mobile');

  useEffect(() => {
    const updateBreakpoint = () => {
      const width = window.innerWidth;

      if (width >= breakpoints.wide) {
        setCurrentBreakpoint('wide');
      } else if (width >= breakpoints.desktop) {
        setCurrentBreakpoint('desktop');
      } else if (width >= breakpoints.tablet) {
        setCurrentBreakpoint('tablet');
      } else {
        setCurrentBreakpoint('mobile');
      }
    };

    updateBreakpoint();
    window.addEventListener('resize', updateBreakpoint);

    return () => window.removeEventListener('resize', updateBreakpoint);
  }, [breakpoints]);

  return {
    current: currentBreakpoint,
    isMobile: currentBreakpoint === 'mobile',
    isTablet: currentBreakpoint === 'tablet',
    isDesktop: currentBreakpoint === 'desktop',
    isWide: currentBreakpoint === 'wide',
    isTabletOrLarger: ['tablet', 'desktop', 'wide'].includes(currentBreakpoint),
    isDesktopOrLarger: ['desktop', 'wide'].includes(currentBreakpoint),
  };
};

// Restaurant-specific responsive utilities
export const useRestaurantResponsive = () => {
  const breakpoint = useBreakpoint({
    mobile: 768, // Phone in portrait
    tablet: 1024, // Tablet (primary target)
    desktop: 1440, // Kitchen displays
    wide: 1920, // Large kitchen displays
  });

  const columns = useResponsiveValue({
    mobile: 1,
    tablet: 2,
    desktop: 3,
    wide: 4,
  });

  const gap = useResponsiveValue({
    mobile: 'gap-2',
    tablet: 'gap-4',
    desktop: 'gap-6',
  });

  const padding = useResponsiveValue({
    mobile: 'p-2',
    tablet: 'p-4',
    desktop: 'p-6',
  });

  const textSize = useResponsiveValue({
    mobile: 'text-sm',
    tablet: 'text-base',
    desktop: 'text-lg',
  });

  return {
    ...breakpoint,
    columns,
    gap,
    padding,
    textSize,
  };
};
