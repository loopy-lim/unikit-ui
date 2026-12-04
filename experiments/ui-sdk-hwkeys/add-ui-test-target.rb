require 'xcodeproj'

project = Xcodeproj::Project.open(ARGV.fetch(0))
app = project.targets.find { |target| target.product_type == 'com.apple.product-type.application' }
abort 'Expected an iOS application target' unless app

name = 'HardwareKeysUITests'
target = project.targets.find { |candidate| candidate.name == name }
unless target
  target = project.new_target(:ui_test_bundle, name, :ios, '16.4')
  target.add_dependency(app)
end
Dir.glob(File.join(__dir__, '*UITests.swift')).sort.each do |path|
  source = project.files.find { |reference| reference.real_path.to_s == path }
  source ||= project.main_group.new_file(path)
  target.add_file_references([source]) unless target.source_build_phase.files_references.include?(source)
end
target.build_configurations.each do |configuration|
  configuration.build_settings.merge!(
    'GENERATE_INFOPLIST_FILE' => 'YES',
    'PRODUCT_BUNDLE_IDENTIFIER' => 'com.anonymous.unikitexpo.hardwarekeysuitests',
    'PRODUCT_NAME' => '$(TARGET_NAME)',
    'SWIFT_VERSION' => '5.0',
    'TEST_TARGET_NAME' => app.name
  )
end
project.save

scheme = Xcodeproj::XCScheme.new
scheme.add_build_target(app)
scheme.add_test_target(target)
scheme.set_launch_target(app)
scheme.save_as(project.path, name, true)
