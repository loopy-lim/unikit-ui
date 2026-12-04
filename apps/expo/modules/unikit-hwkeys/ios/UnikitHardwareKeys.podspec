Pod::Spec.new do |s|
  s.name = 'UnikitHardwareKeys'
  s.version = '1.0.0'
  s.summary = 'Hardware keyboard responder for the UniKit Expo demo'
  s.homepage = 'https://github.com/loopy-lim/unikit-ui'
  s.license = 'MIT'
  s.author = 'UniKit'
  s.platform = :ios, '16.4'
  s.source = { git: 'https://github.com/loopy-lim/unikit-ui.git' }
  s.source_files = '*.swift'
  s.static_framework = true
  s.dependency 'ExpoModulesCore'
end
