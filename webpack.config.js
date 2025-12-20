const path = require('path');
const CopyPlugin = require('copy-webpack-plugin');
const webpack = require('webpack');
const dotenv = require('dotenv');

dotenv.config();

module.exports = {
   mode: "production",
   entry: {
      "background": ["./src/app/background.ts"],
      "popup": ["./src/app/popup.ts"],
      "html-page-content": ["./src/app/html-page-content.ts"],
      "preview-page-content": ["./src/app/preview-page-content.ts"]
   },
   output: {
      path: path.join(__dirname, "dist"),
      filename: "[name].js"
   },
   resolve: {
      extensions: [".ts", ".js"]
   },
   module: {
      rules: [
         {
            test: /\.ts$/,
            loader: "ts-loader",
            exclude: /node_modules/
         }
      ]
   },
   plugins: [
      new CopyPlugin({
         patterns: [
           {
             from: ".",
             to: ".",
             context: "public",
             transform(content, absoluteFrom) {
               // Replace placeholder for preview host in manifest.json at build time
               if (absoluteFrom.endsWith("manifest.json")) {
                 const preview = process.env.PREVIEW_BASE_URL || "https://github-html-preview.dohyeon5626.com";
                 return Buffer.from(content.toString().replace(/__PREVIEW_HOST__/g, preview));
               }
               return content;
             }
           }
         ]
      }),
      new webpack.DefinePlugin({
         __API_BASE_URL__: JSON.stringify(process.env.API_BASE_URL || "https://api.dohyeon5626.com"),
         __PREVIEW_BASE_URL__: JSON.stringify(process.env.PREVIEW_BASE_URL || "https://github-html-preview.dohyeon5626.com")
      })
   ]
};
