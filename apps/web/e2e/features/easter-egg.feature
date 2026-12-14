Feature: Easter egg
  The Konami code opens a hidden dialog on desktop.

  @desktop
  Scenario: The Konami code opens the dialog and Escape closes it
    Given I open "/"
    When I press the key "ArrowUp"
    And I press the key "ArrowUp"
    And I press the key "ArrowDown"
    And I press the key "ArrowDown"
    And I press the key "ArrowLeft"
    And I press the key "ArrowRight"
    And I press the key "ArrowLeft"
    And I press the key "ArrowRight"
    And I press the key "b"
    And I press the key "a"
    Then I see the exact text "Has encontrado el huevo de Pascua"
    And the page has no accessibility violations
    When I press the key "Escape"
    Then I do not see the exact text "Has encontrado el huevo de Pascua"

  @desktop
  Scenario: A wrong key keeps the dialog closed
    Given I open "/"
    When I press the key "ArrowUp"
    And I press the key "ArrowUp"
    And I press the key "ArrowDown"
    And I press the key "x"
    And I press the key "ArrowDown"
    And I press the key "ArrowLeft"
    And I press the key "ArrowRight"
    And I press the key "ArrowLeft"
    And I press the key "ArrowRight"
    And I press the key "b"
    And I press the key "a"
    Then I do not see the exact text "Has encontrado el huevo de Pascua"
