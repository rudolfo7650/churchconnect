# Church Member App Design Guidelines

## Design Approach: Hybrid (Reference + System)
**Primary Reference**: Modern church platforms like Church Center, YouVersion, and Subsplash
**Design System**: Material Design 3 with custom church-focused adaptations
**Rationale**: Church apps require both trustworthy utility (member management, donations) and emotional connection (community, worship)

## Core Design Principles
- **Trust & Accessibility**: Clean, readable interfaces that serve all age groups
- **Community Focus**: Warm, welcoming aesthetics that foster connection
- **Spiritual Reverence**: Respectful use of space and calming color palettes
- **Multi-generational Appeal**: Simple navigation with clear visual hierarchy

## Color Palette
### Primary Colors
- **Light Mode**: 220 20% 25% (Deep navy blue for trust and stability)
- **Dark Mode**: 220 15% 85% (Soft light blue-gray)

### Secondary/Accent Colors
- **Warm Accent**: 25 45% 65% (Warm terracotta for community warmth)
- **Success**: 140 40% 45% (Muted green for positive actions)
- **Warning**: 35 65% 55% (Warm amber for gentle alerts)

### Background Treatments
- **Light Mode**: Soft warm whites (45 25% 98%) with subtle cream undertones
- **Dark Mode**: Deep navy-grays (220 15% 8%) for comfortable evening reading
- **Gradient Usage**: Subtle vertical gradients in hero sections, transitioning from primary to 10% lighter

## Typography
**Primary Font**: Inter (Google Fonts) - excellent readability across devices
**Heading Font**: Poppins (Google Fonts) - friendly yet professional for headings
**Font Hierarchy**:
- Display: Poppins 600 (32-48px)
- Headings: Poppins 500 (20-28px)
- Body: Inter 400 (16px)
- Caption: Inter 400 (14px)

## Layout System
**Spacing Scale**: Tailwind units of 2, 4, 6, 8, 12, 16
- **Micro spacing**: p-2, m-2 (8px) for tight elements
- **Standard spacing**: p-4, m-4 (16px) for most components
- **Section spacing**: p-8, m-8 (32px) for major sections
- **Large spacing**: p-12, m-12 (48px) for page-level separation

## Component Library

### Navigation
- **Top Navigation**: Clean header with church logo, user avatar, notifications
- **Bottom Navigation** (Mobile): 4-5 primary tabs with icons (Home, Events, Chat, Shop, Profile)
- **Sidebar** (Desktop Admin): Collapsible with grouped menu items

### Cards & Content
- **Event Cards**: Rounded corners (8px), subtle shadows, image headers with overlay text
- **Announcement Cards**: Full-width with left accent border in primary color
- **Prayer Request Cards**: Minimal design with discrete action buttons

### Forms & Inputs
- **Input Style**: Material Design 3 outlined inputs with floating labels
- **Buttons**: 
  - Primary: Filled with primary color
  - Secondary: Outlined with primary border
  - Tertiary: Text-only for less important actions

### Data Displays
- **Lists**: Clean rows with dividers, icons for categories
- **Calendar**: Month/week views with event dots in primary color
- **Analytics** (Admin): Card-based metrics with subtle color coding

## Role-Specific Design Adaptations

### Member App
- **Warm, Community-Focused**: Softer shadows, rounded elements
- **Content-First**: Large readable text, generous spacing
- **Visual Hierarchy**: Clear distinction between different content types

### Church Admin Dashboard
- **Professional Efficiency**: Tighter spacing, more data density
- **Action-Oriented**: Prominent CTAs for content creation
- **Status Indicators**: Clear visual feedback for content states

### Super Admin Dashboard
- **Data-Dense**: Tables and metrics take precedence
- **Systematic**: Consistent patterns across all management interfaces
- **Overview-Focused**: Dashboard widgets for quick insights

## Images & Media
- **Hero Images**: Not prominent - focus on community photos in smaller card formats
- **Event Images**: 16:9 aspect ratio cards with subtle overlay gradients
- **Profile Pictures**: Circular with soft border in secondary color
- **Church Logos**: Prominent in navigation, respectful sizing
- **Content Images**: Rounded corners, consistent aspect ratios

## Accessibility & Interaction
- **Touch Targets**: Minimum 44px for all interactive elements
- **Focus States**: Clear keyboard navigation with primary color outline
- **Dark Mode**: Consistent implementation across all role interfaces
- **Loading States**: Skeleton screens matching content structure
- **Error States**: Gentle messaging with warm accent color highlights

## Animations
**Minimal Approach**: Subtle page transitions and micro-interactions only
- **Page Transitions**: Gentle fade-ins (200ms)
- **Form Feedback**: Soft success/error animations
- **Loading**: Simple skeleton screens, no spinners

This design creates a trustworthy, accessible platform that serves both the spiritual and practical needs of church communities while maintaining professional admin functionality.