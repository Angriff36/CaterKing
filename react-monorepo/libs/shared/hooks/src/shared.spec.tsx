import { render } from '@testing-library/react';

import ReactMonorepoShared from './shared';

describe('ReactMonorepoShared', () => {
  it('should render successfully', () => {
    const { baseElement } = render(<ReactMonorepoShared />);
    expect(baseElement).toBeTruthy();
  });
});
