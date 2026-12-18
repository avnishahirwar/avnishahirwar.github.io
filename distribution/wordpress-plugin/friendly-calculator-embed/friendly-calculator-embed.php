<?php
/**
 * Plugin Name: Friendly Calculator Embed
 * Plugin URI: https://friendlycalculator.in/developers/
 * Description: Embed selected free Friendly Calculator tools in WordPress posts and pages with a shortcode.
 * Version: 1.0.0
 * Requires at least: 5.8
 * Requires PHP: 7.4
 * Author: Friendly Calculator
 * Author URI: https://friendlycalculator.in/
 * License: GPL-2.0-or-later
 * License URI: https://www.gnu.org/licenses/gpl-2.0.html
 * Text Domain: friendly-calculator-embed
 */

if (!defined('ABSPATH')) {
    exit;
}

/**
 * Render a responsive Friendly Calculator iframe.
 *
 * Usage: [friendly_calculator calculator="loan-emi" height="760"]
 */
function fc_embed_shortcode($atts) {
    $atts = shortcode_atts(
        array(
            'calculator' => 'loan-emi',
            'height' => '760',
            'title' => 'Friendly Calculator',
        ),
        $atts,
        'friendly_calculator'
    );

    $calculators = array(
        'basic' => '/embed/basic-calculator.html',
        'loan-emi' => '/calculators/loan-emi-calculator.html',
        'home-loan-emi' => '/calculators/home-loan-emi-calculator.html',
        'gst' => '/calculators/gst-calculator.html',
        'sip' => '/calculators/sip-calculator.html',
        'fd' => '/calculators/fd-calculator.html',
        'income-tax' => '/calculators/income-tax-calculator.html',
        'salary' => '/calculators/ctc-salary-calculator.html',
    );

    $key = sanitize_key($atts['calculator']);
    if (!isset($calculators[$key])) {
        return '<p>' . esc_html__('Unknown Friendly Calculator tool. Check the shortcode calculator value.', 'friendly-calculator-embed') . '</p>';
    }

    $height = absint($atts['height']);
    if ($height < 420 || $height > 1200) {
        $height = 760;
    }

    $title = sanitize_text_field($atts['title']);
    if ($title === '') {
        $title = 'Friendly Calculator';
    }

    $src = 'https://friendlycalculator.in/embed/?src=' . rawurlencode($calculators[$key]);

    return sprintf(
        '<div class="fc-embed-wrap" style="width:100%%;max-width:100%%;overflow:hidden"><iframe src="%1$s" title="%2$s" loading="lazy" width="100%%" height="%3$d" style="display:block;width:100%%;max-width:100%%;border:0" referrerpolicy="strict-origin-when-cross-origin" allow="clipboard-write"></iframe></div>',
        esc_url($src),
        esc_attr($title),
        $height
    );
}
add_shortcode('friendly_calculator', 'fc_embed_shortcode');
