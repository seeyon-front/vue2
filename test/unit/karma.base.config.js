const alias = require('../../scripts/alias')
const featureFlags = require('../../scripts/feature-flags')
const webpack = require('webpack')

const webpackConfig = {
  mode: 'development',
  resolve: {
    alias: alias
  },
  module: {
    rules: [
      {
        test: /\.js$/,
        loader: 'babel-loader',
        exclude: /node_modules/
      }
    ]
  },
  plugins: [
    new webpack.DefinePlugin({
      __WEEX__: false,
      'process.env': {
        // NODE_ENV is read from a global at run time (undefined = development),
        // so test/unit/coverage-supplement can exercise production-only branches,
        // see test/unit/coverage-supplement/helpers.js
        NODE_ENV: 'window.__VUE_TEST_NODE_ENV__',
        TRANSITION_DURATION: process.env.CI ? 100 : 50,
        TRANSITION_BUFFER: 10,
        ...featureFlags,
        // feature flags are off in every build; reading this one at run time lets
        // a spec turn the v-bind .prop shorthand on (the parser module must be
        // evaluated again, its dirRE is fixed at load time)
        VBIND_PROP_SHORTHAND: 'window.__VUE_TEST_VBIND_PROP_SHORTHAND__'
      }
    })
  ],
  devtool: '#inline-source-map'
}

// shared config for all unit tests
module.exports = {
  frameworks: ['jasmine'],
  files: [
    './index.js'
  ],
  preprocessors: {
    './index.js': ['webpack', 'sourcemap']
  },
  webpack: webpackConfig,
  webpackMiddleware: {
    noInfo: true
  },
  plugins: [
    'karma-jasmine',
    'karma-mocha-reporter',
    'karma-sourcemap-loader',
    'karma-webpack'
  ]
}
