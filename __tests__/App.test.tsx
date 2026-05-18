/**
 * @format
 */

import React from 'react';
import ReactTestRenderer from 'react-test-renderer';

jest.mock('../src/navigation/RootNavigator', () => ({
  RootNavigator: () => null,
}));

jest.mock('react-redux', () => {
  const R = require('react') as typeof import('react');
  return {
    Provider: ({children}: {children: React.ReactNode}) =>
      R.createElement(R.Fragment, null, children),
  };
});

jest.mock('../src/redux/store', () => ({
  store: {
    getState: () => ({}),
    dispatch: () => ({}),
    subscribe: () => () => {},
    replaceReducer: () => {},
  },
}));

import App from '../App';

test('renders correctly', async () => {
  await ReactTestRenderer.act(() => {
    ReactTestRenderer.create(<App />);
  });
});
