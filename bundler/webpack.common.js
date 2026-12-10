const CopyWebpackPlugin = require('copy-webpack-plugin');
const HtmlWebpackPlugin = require('html-webpack-plugin');
const MiniCSSExtractPlugin = require('mini-css-extract-plugin');
const path = require('path');
const errorPageBase = process.env.PUBLIC_BASE_PATH || (process.env.SITE_URL ? new URL(process.env.SITE_URL).pathname : '/');
if (!/^\/(?:[a-zA-Z0-9_-]+\/)*$/.test(errorPageBase)) throw new Error('PUBLIC_BASE_PATH must be a slash-delimited path, e.g. /portfolio-3d/.');

module.exports = {
    entry: {
        main: path.resolve(__dirname, '../src/script.ts'),
        'laptop/workspace': {
            import: path.resolve(__dirname, '../static/laptop/desktop.js'),
            filename: '[name].js',
        },
        'tablet/workspace': {
            import: path.resolve(__dirname, '../static/tablet/tablet.js'),
            filename: '[name].js',
        },
    },
    output: {
        hashFunction: 'xxhash64',
        filename: 'bundle.[contenthash].js',
        path: path.resolve(__dirname, '../public'),
    },
    devtool: 'source-map',
    plugins: [
        new CopyWebpackPlugin({
            patterns: [
                {
                    from: path.resolve(__dirname, '../static/404.html'),
                    to: '404.html',
                    transform: content => content.toString().replaceAll('__STUDIO_BASE__', errorPageBase),
                },
                {
                    from: path.resolve(__dirname, '../static'),
                    // Uploaded artwork originals stay local; work/ contains optimized previews.
                    globOptions: { ignore: [
                        '**/404.html',
                        '**/laptop/studio-display-wallpaper.png',
                        '**/laptop/media/*.png', '**/images/preview*.jpg', '**/images/favicon*',
                        '**/textures/monitor/**', '**/textures/environmentMap/**', '**/models/**',
                        '**/audio/computer/**', '**/audio/radio/**', '**/draco/**', '**/*.d.ts',
                    ] },
                },
            ],
        }),
        new HtmlWebpackPlugin({
            template: path.resolve(__dirname, '../src/index.html'),
            chunks: ['main'],
            minify: true,
        }),
        new MiniCSSExtractPlugin(),
    ],
    resolve: {
        alias: {
            three: path.resolve('./node_modules/three'),
        },
        extensions: ['.tsx', '.ts', '.js'],
    },
    module: {
        rules: [
            // HTML
            {
                test: /\.(html)$/,
                use: [{
                    loader: 'html-loader',
                    options: {
                        sources: {
                            urlFilter: (_attribute, url) => !['./favicon-64.png', './apple-touch-icon.png'].includes(url.split('?')[0]),
                        },
                    },
                }],
            },
            {
                test: /\.ts?$/,
                use: 'ts-loader',
                exclude: /node_modules/,
            },
            // JS
            {
                test: /\.tsx$/,
                exclude: /node_modules/,
                use: ['babel-loader'],
            },

            // CSS
            {
                test: /\.css$/,
                use: [MiniCSSExtractPlugin.loader, 'css-loader'],
            },

            // Images
            {
                test: /\.(jpg|png|gif|svg)$/,
                type: 'asset/resource',
                generator: {
                    filename: 'assets/images/[hash][ext]',
                },
            },
            // Audio
            {
                test: /\.(mp3|wav)$/,
                loader: 'file-loader',
                options: {
                    name: '[path][name].[ext]',
                },
            },
            // Fonts
            {
                test: /\.(ttf|eot|woff|woff2)$/,
                type: 'asset/resource',
                generator: {
                    filename: 'assets/fonts/[hash][ext]',
                },
            },
            // Shaders
            {
                test: /\.(glsl|vs|fs|vert|frag)$/,
                exclude: /node_modules/,
                use: ['glslify-import-loader', 'raw-loader', 'glslify-loader'],
            },
        ],
    },
};
