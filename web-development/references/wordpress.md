# WordPress and WooCommerce

Read when: Building or changing a theme, plugin, block, or WooCommerce customization.

## First

Find the minimum WordPress, WooCommerce, and PHP versions in the plugin or theme header. Code must run there, not only on your machine. Then see what kind of site it is: block theme (`theme.json`, `templates/*.html`), classic theme, or a page builder such as Elementor. A change made in the wrong layer is overwritten or never appears.

| Need | Put it in |
| --- | --- |
| Changing how a parent theme looks | Child theme, or `theme.json` in a block theme |
| Functionality that should survive a theme change | A plugin |
| Small site-specific behavior | A site plugin or `mu-plugins` |
| Core, a parent theme, or someone's plugin | Never edit. Use hooks; the update will erase it |

## Conventions

- Prefix every function, option, hook, handle, and meta key, or use a namespace.
- `defined( 'ABSPATH' ) || exit;` at the top of PHP files.
- Enqueue assets with `wp_enqueue_script` and `wp_enqueue_style`, only on pages that need them, with a version for cache busting. Do not print tags by hand or load another jQuery.
- Translate every visible string: `esc_html__( 'Save', 'my-plugin' )`. The text domain must be a literal.
- Dates with `wp_date()`, HTTP with `wp_remote_get()`, files with the filesystem API.
- Create tables with `dbDelta` on activation plus a stored schema version for upgrades. The activation hook does not run on updates.
- Delete your data in `uninstall.php`, not on deactivation.

Every handler checks a capability and a nonce, sanitizes on the way in, and escapes on the way out. `is_admin()` checks where, not who.

## Queries

```php
<?php
$query = new WP_Query( array(
	'post_type'              => 'shipment',
	'posts_per_page'         => 20,
	'no_found_rows'          => true,   // skip the total count when there is no pagination
	'update_post_meta_cache' => true,
	'meta_query'             => array(
		array( 'key' => 'route', 'value' => 'tbilisi-berlin' ),
	),
) );
while ( $query->have_posts() ) {
	$query->the_post();
	printf( '<li>%s</li>', esc_html( get_the_title() ) );
}
wp_reset_postdata();
```

- `posts_per_page => -1` works in development and times out in production.
- `meta_query` on `meta_value` has no useful index. For filtering many rows, use a taxonomy or a custom table.
- Never `query_posts()`. To change the main query, use `pre_get_posts` with `is_main_query()` and `! is_admin()`.
- Cache expensive results in a transient, with a key that covers everything the result depends on, and clear it when the data changes.
- Large autoloaded options slow every request. Pass `false` for autoload on big or rare ones.

## WooCommerce

- Read and write through objects: `wc_get_order()`, `wc_get_product()`, `$order->get_meta()`, `$order->save()`. Direct `get_post_meta` on orders breaks with High-Performance Order Storage. Declare compatibility:

```php
<?php
add_action( 'before_woocommerce_init', function () {
	if ( class_exists( \Automattic\WooCommerce\Utilities\FeaturesUtil::class ) ) {
		\Automattic\WooCommerce\Utilities\FeaturesUtil::declare_compatibility( 'custom_order_tables', __FILE__, true );
	}
} );
```

- The block cart and checkout ignore most classic template overrides and PHP checkout hooks. Find out which one the shop uses before choosing an approach; blocks need the Store API and its extension points.
- Copying a template into the theme freezes it. Prefer a hook. If you must override, record the template version and check it after updates.
- Prices through `wc_price()`, and totals through the order's own calculation.
- Long work goes to Action Scheduler (`as_enqueue_async_action`), not to the page request.
- Test guest and signed-in checkout, a coupon, a variation, tax settings, a failed payment, and a refund.

## Verify

Turn on `WP_DEBUG` and `WP_DEBUG_LOG` locally and leave the log clean. Check with caching on, signed out, and as the lowest role that should have access. Query Monitor shows slow and repeated queries. Run `wp plugin check` or PHP_CodeSniffer with the WordPress standard if the project has them. After changing rewrite rules or post types, flush permalinks once on activation, never on each request.
