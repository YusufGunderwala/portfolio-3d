const { merge } = require('webpack-merge')
const commonConfiguration = require('./webpack.common.js')
const StudioSeoPlugin = require('./StudioSeoPlugin.cjs')
const { CleanWebpackPlugin } = require('clean-webpack-plugin')

module.exports = merge(
    commonConfiguration,
    {
        mode: 'production',
        devtool: false,
        plugins:
        [
            new CleanWebpackPlugin(),
            new StudioSeoPlugin()
        ]
    }
)
