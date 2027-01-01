<?php
/**
 * Plugin Name:       Friendly Calculator Embed
 * Plugin URI:         https://friendlycalculator.in/plugins/friendly-calculator-embed/
 * Description:        Embed free, responsive Friendly Calculator widgets (loan EMI, SIP, GST, income tax, salary and more) into any post, page or widget area with a simple shortcode or block.
 * Version:            1.0.0
 * Requires at least:  5.8
 * Requires PHP:       7.4
 * Author:             Friendly Calculator
 * Author URI:         https://friendlycalculator.in/
 * License:            GPL-2.0-or-later
 * License URI:        https://www.gnu.org/licenses/gpl-2.0.html
 * Text Domain:        friendly-calculator-embed
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit; // No direct access.
}

define( 'FCE_VERSION', '1.0.0' );
define( 'FCE_BASE_URL', 'https://friendlycalculator.in' );

/**
 * Supported calculators: shortcode slug => [ path on friendlycalculator.in, label ].
 * Paths match the live calculator pages, so the "Powered by Friendly Calculator"
 * attribution link under every embed always points at a real, working page.
 */
function fce_get_calculators() {
	return array(
		'basic'              => array( '/embed/basic-calculator.html', 'Basic Calculator' ),
		'loan-emi'           => array( '/calculators/loan-emi-calculator.html', 'Loan EMI Calculator' ),
		'home-loan-emi'      => array( '/calculators/home-loan-emi-calculator.html', 'Home Loan EMI Calculator' ),
		'loan-prepayment'    => array( '/calculators/loan-prepayment-calculator.html', 'Loan Prepayment Calculator' ),
		'gst'                => array( '/calculators/gst-calculator.html', 'GST Calculator' ),
		'sip'                => array( '/calculators/sip-calculator.html', 'SIP Calculator' ),
		'fd'                 => array( '/calculators/fd-calculator.html', 'FD Calculator' ),
		'rd'                 => array( '/calculators/rd-calculator.html', 'RD Calculator' ),
		'nps'                => array( '/calculators/nps-calculator.html', 'NPS Calculator' ),
		'hra'                => array( '/calculators/hra-calculator.html', 'HRA Exemption Calculator' ),
		'ctc-salary'         => array( '/calculators/ctc-salary-calculator.html', 'CTC to In-Hand Salary Calculator' ),
		'income-tax'         => array( '/calculators/income-tax-calculator.html', 'Income Tax Calculator' ),
		'salary'             => array( '/calculators/salary-calculator.html', 'Salary Calculator' ),
		'home-loan-emi-hi'   => array( '/hi/calculators/home-loan-emi-calculator.html', 'Home Loan EMI Calculator (Hindi)' ),
		'sip-hi'             => array( '/hi/calculators/sip-calculator.html', 'SIP Calculator (Hindi)' ),
		'fd-hi'              => array( '/hi/calculators/fd-calculator.html', 'FD Calculator (Hindi)' ),
		'income-tax-hi'      => array( '/hi/calculators/income-tax-calculator.html', 'Income Tax Calculator (Hindi)' ),
	);
}

/**
 * [friendly_calculator tool="loan-emi" height="640"]
 */
function fce_render_shortcode( $atts ) {
	$atts = shortcode_atts(
		array(
			'tool'   => 'basic',
			'height' => '620',
		),
		$atts,
		'friendly_calculator'
	);

	$calculators = fce_get_calculators();
	$tool_key    = sanitize_key( $atts['tool'] );

	if ( ! isset( $calculators[ $tool_key ] ) ) {
		if ( current_user_can( 'edit_posts' ) ) {
			return '<p><em>Friendly Calculator: unknown tool "' . esc_html( $atts['tool'] ) . '". Valid options: ' . esc_html( implode( ', ', array_keys( $calculators ) ) ) . '</em></p>';
		}
		$tool_key = 'basic';
	}

	list( $path, $label ) = $calculators[ $tool_key ];
	$height  = max( 300, absint( $atts['height'] ) );
	$src     = FCE_BASE_URL . '/embed/?src=' . rawurlencode( $path ) . '&embed=1';
	$page_url = FCE_BASE_URL . $path;
	$uid     = 'fce-' . substr( md5( $src . wp_rand() ), 0, 8 );

	ob_start();
	?>
	<div class="fce-wrapper" id="<?php echo esc_attr( $uid ); ?>">
		<iframe
			src="<?php echo esc_url( $src ); ?>"
			title="<?php echo esc_attr( $label . ' — Friendly Calculator' ); ?>"
			loading="lazy"
			referrerpolicy="strict-origin-when-cross-origin"
			style="width:100%;border:0;display:block;height:<?php echo esc_attr( $height ); ?>px;"
		></iframe>
		<p class="fce-credit" style="font-size:12px;margin:6px 0 0;opacity:.75;">
			Powered by
			<a href="<?php echo esc_url( $page_url ); ?>" target="_blank" rel="noopener noreferrer"><?php echo esc_html( $label ); ?></a>
			on <a href="<?php echo esc_url( FCE_BASE_URL . '/' ); ?>" target="_blank" rel="noopener noreferrer">Friendly Calculator</a>
		</p>
	</div>
	<?php
	return ob_get_clean();
}
add_shortcode( 'friendly_calculator', 'fce_render_shortcode' );

/**
 * Classic widget so the calculator can be dropped into a sidebar/footer
 * without touching post content.
 */
class FCE_Widget extends WP_Widget {
	public function __construct() {
		parent::__construct(
			'fce_widget',
			__( 'Friendly Calculator', 'friendly-calculator-embed' ),
			array( 'description' => __( 'Embed a free Friendly Calculator tool.', 'friendly-calculator-embed' ) )
		);
	}

	public function widget( $args, $instance ) {
		echo $args['before_widget']; // phpcs:ignore WordPress.Security.EscapeOutput
		if ( ! empty( $instance['title'] ) ) {
			echo $args['before_title'] . esc_html( $instance['title'] ) . $args['after_title']; // phpcs:ignore
		}
		echo fce_render_shortcode(
			array(
				'tool'   => isset( $instance['tool'] ) ? $instance['tool'] : 'basic',
				'height' => isset( $instance['height'] ) ? $instance['height'] : '500',
			)
		);
		echo $args['after_widget']; // phpcs:ignore
	}

	public function form( $instance ) {
		$title  = isset( $instance['title'] ) ? $instance['title'] : '';
		$tool   = isset( $instance['tool'] ) ? $instance['tool'] : 'basic';
		$height = isset( $instance['height'] ) ? $instance['height'] : '500';
		$calculators = fce_get_calculators();
		?>
		<p>
			<label for="<?php echo esc_attr( $this->get_field_id( 'title' ) ); ?>"><?php esc_html_e( 'Title:', 'friendly-calculator-embed' ); ?></label>
			<input class="widefat" id="<?php echo esc_attr( $this->get_field_id( 'title' ) ); ?>" name="<?php echo esc_attr( $this->get_field_name( 'title' ) ); ?>" type="text" value="<?php echo esc_attr( $title ); ?>">
		</p>
		<p>
			<label for="<?php echo esc_attr( $this->get_field_id( 'tool' ) ); ?>"><?php esc_html_e( 'Calculator:', 'friendly-calculator-embed' ); ?></label>
			<select class="widefat" id="<?php echo esc_attr( $this->get_field_id( 'tool' ) ); ?>" name="<?php echo esc_attr( $this->get_field_name( 'tool' ) ); ?>">
				<?php foreach ( $calculators as $key => $data ) : ?>
					<option value="<?php echo esc_attr( $key ); ?>" <?php selected( $tool, $key ); ?>><?php echo esc_html( $data[1] ); ?></option>
				<?php endforeach; ?>
			</select>
		</p>
		<p>
			<label for="<?php echo esc_attr( $this->get_field_id( 'height' ) ); ?>"><?php esc_html_e( 'Height (px):', 'friendly-calculator-embed' ); ?></label>
			<input class="widefat" id="<?php echo esc_attr( $this->get_field_id( 'height' ) ); ?>" name="<?php echo esc_attr( $this->get_field_name( 'height' ) ); ?>" type="number" step="10" min="300" value="<?php echo esc_attr( $height ); ?>">
		</p>
		<?php
	}

	public function update( $new_instance, $old_instance ) {
		$instance            = array();
		$instance['title']   = sanitize_text_field( $new_instance['title'] );
		$instance['tool']    = sanitize_key( $new_instance['tool'] );
		$instance['height']  = absint( $new_instance['height'] );
		return $instance;
	}
}
add_action( 'widgets_init', function () {
	register_widget( 'FCE_Widget' );
} );

/**
 * Gutenberg block (no-build, server-rendered) so block editor users get
 * a "Friendly Calculator" block without a JS build step.
 */
function fce_register_block() {
	if ( ! function_exists( 'register_block_type' ) ) {
		return;
	}
	register_block_type(
		'friendly-calculator/embed',
		array(
			'render_callback' => function ( $attributes ) {
				return fce_render_shortcode(
					array(
						'tool'   => isset( $attributes['tool'] ) ? $attributes['tool'] : 'basic',
						'height' => isset( $attributes['height'] ) ? $attributes['height'] : '620',
					)
				);
			},
			'attributes'      => array(
				'tool'   => array( 'type' => 'string', 'default' => 'basic' ),
				'height' => array( 'type' => 'number', 'default' => 620 ),
			),
		)
	);
}
add_action( 'init', 'fce_register_block' );
