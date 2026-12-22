# WordPress and WooCommerce

Read when: Writing or reviewing a plugin, theme, AJAX handler, REST route, shortcode, or WooCommerce integration, or hardening a WordPress site.

Every handler needs four things, and each does a different job. Missing any one is a vulnerability.

| Step | Function | Stops |
| --- | --- | --- |
| Permission | `current_user_can( 'edit_post', $id )` with the narrowest capability and the object id | Users doing what they may not |
| Intent | `check_ajax_referer()`, `check_admin_referer()` | Forged requests from another site |
| Input | `absint`, `sanitize_text_field( wp_unslash( ... ) )`, `sanitize_email`, `sanitize_key` | Wrong shape and type |
| Output | `esc_html`, `esc_attr`, `esc_url`, `wp_kses_post`, at the moment of printing | Script in the page |

A nonce is not permission: every logged-in visitor to the page has one. `is_admin()` is not permission either. It is true for any request to an admin URL, including `admin-ajax.php` from a visitor.

## A complete handler

```php
<?php
add_action( 'wp_ajax_myshop_update_note', 'myshop_update_note' ); // no nopriv: signed-in users only

function myshop_update_note() {
	check_ajax_referer( 'myshop_update_note', 'nonce' );

	$order_id = isset( $_POST['order_id'] ) ? absint( $_POST['order_id'] ) : 0;
	if ( ! $order_id || ! current_user_can( 'edit_shop_orders' ) ) {
		wp_send_json_error( array( 'message' => __( 'You cannot edit this order.', 'myshop' ) ), 403 );
	}

	$order = wc_get_order( $order_id );
	if ( ! $order ) {
		wp_send_json_error( array( 'message' => __( 'Order not found.', 'myshop' ) ), 404 );
	}

	$note = isset( $_POST['note'] ) ? sanitize_textarea_field( wp_unslash( $_POST['note'] ) ) : '';
	$order->update_meta_data( '_myshop_note', $note );
	$order->save();

	wp_send_json_success( array( 'note' => $note ) );
}
```

Using `wc_get_order` and its methods, rather than `get_post_meta`, keeps this working with High-Performance Order Storage.

## REST routes

```php
<?php
add_action( 'rest_api_init', function () {
	register_rest_route( 'myshop/v1', '/orders/(?P<id>\d+)/note', array(
		'methods'             => 'POST',
		'callback'            => 'myshop_rest_note',
		'permission_callback' => function () {
			return current_user_can( 'edit_shop_orders' );
		},
		'args'                => array(
			'id'   => array( 'type' => 'integer', 'required' => true ),
			'note' => array( 'type' => 'string', 'required' => true, 'maxLength' => 2000, 'sanitize_callback' => 'sanitize_textarea_field' ),
		),
	) );
} );
```

`'permission_callback' => '__return_true'` declares the route public. It is right only for data anyone may read.

## Database

```php
<?php
global $wpdb;
$columns = array( 'created' => 'created_at', 'amount' => 'amount' );
$column  = $columns[ $_GET['sort'] ?? '' ] ?? 'created_at';            // allowlist: names cannot be bound with %s
$search  = '%' . $wpdb->esc_like( sanitize_text_field( wp_unslash( $_GET['s'] ?? '' ) ) ) . '%';

$rows = $wpdb->get_results( $wpdb->prepare(
	"SELECT id, amount FROM {$wpdb->prefix}myshop_report WHERE label LIKE %s ORDER BY {$column} DESC LIMIT %d",
	$search,
	50
) );
```

`%i` binds identifiers from WordPress 6.2 on; check the plugin's minimum version before using it. `esc_sql` does not replace `prepare`. Do not put quotes around `%s`.

## Where plugins get compromised

| Pattern | Why it fails |
| --- | --- |
| `wp_ajax_nopriv_` on anything that writes | Open to the internet. Needs validation, limits, and a reason to exist |
| `update_option( $_POST['key'], $_POST['value'] )` | Sets `default_role` to administrator and opens registration |
| `extract( $_POST )`, `unserialize( $_POST[...] )` | Overwrites variables; object injection |
| `include $_GET['tab'] . '.php'` | Runs other files |
| Shortcode attributes printed without escaping | A contributor stores XSS that runs for administrators |
| `wp_localize_script` with an API secret | Printed into the page source |
| Upload handling by hand | Use `wp_handle_upload` with a MIME allowlist |
| `wp_remote_get( $_POST['url'] )` | Use `wp_safe_remote_get`, and still allowlist hosts where you can |

## WooCommerce

- Recalculate price, discount, shipping, and tax on the server. Hidden fields are user input.
- Order pages for guests check the order key: `hash_equals( $order->get_order_key(), $key )`.
- Mark an order paid only from the gateway's verified callback, after comparing amount and currency. Call `$order->payment_complete()` once; check `$order->is_paid()` first.
- Do not log full gateway payloads.

## Site hardening, in order of value

1. Update core, plugins, and themes. Remove, not just deactivate, what is unused. Outdated plugins are the usual way in.
2. Never install pirated ("nulled") plugins or themes. They commonly carry backdoors.
3. MFA for administrators, individual accounts, and the lowest role that works.
4. `define( 'DISALLOW_FILE_EDIT', true );` in `wp-config.php`, unique salts, debug display off.
5. No PHP execution in `wp-content/uploads`.
6. Backups off the server, with a restore actually tested.
7. Login attempts limited. Turn off XML-RPC if nothing uses it.
