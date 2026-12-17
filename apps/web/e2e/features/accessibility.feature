Feature: Accessibility
  Every route and every important state meets WCAG 2.2 AA with no axe violations.

  Scenario Outline: Accessibility of <route>
    Given I open "<route>"
    Then I see the heading level one
    And the page has no accessibility violations

    Examples:
      | route                  |
      | /                      |
      | /gravity               |
      | /orbits                |
      | /bibliography          |
      | /orbits/lagrange       |
      | /orbits/figure-eight   |
      | /orbits/butterfly-i    |
      | /orbits/goggles        |
      | /orbits/moth-i         |
      | /orbits/yin-yang-i     |
      | /orbits/no-such-orbit  |

  @lang-en-GB
  Scenario Outline: Accessibility of the English <route>
    Given I open "<route>"
    Then I see the heading level one
    And the page has no accessibility violations

    Examples:
      | route                  |
      | /en                    |
      | /en/gravity            |
      | /en/orbits             |
      | /en/bibliography       |
      | /en/orbits/goggles     |
      | /en/orbits/explorer    |
      | /en/orbits/no-such-orbit |

  Scenario: Accessibility of the explorer
    Given I open "/orbits/explorer"
    Then I see the text "vuelve" within 15 seconds
    And the page has no accessibility violations

  @assessment
  Scenario: Accessibility of a lab asking for a prediction
    Given I open "/gravity"
    And I look at the "force-lab" lab
    When I press "ArrowRight" on the slider "Distancia entre sus centros"
    Then I see the exact text "Haz tu predicción"
    And the page has no accessibility violations

  @assessment
  Scenario: Accessibility of a lab after its verdict
    Given I open "/gravity"
    And I look at the "force-lab" lab
    When I press "ArrowRight" on the slider "Distancia entre sus centros"
    And I pick the prediction "× 0,444"
    And I click the button "Comprobar"
    Then the status says "Acertaste."
    And the page has no accessibility violations

  Scenario: Accessibility of the gallery with other filters
    Given I open "/orbits"
    When I click the exact text "Inestables"
    And I click the exact text "Periodo"
    Then I see the text matching "\d de las seis órbitas"
    And the page has no accessibility violations

  @assessment
  Scenario: Accessibility of the nudge prediction after its verdict
    Given I open "/orbits/figure-eight"
    And I look inside the region "Predicción"
    When I click the exact text "Seguirá viéndose igual"
    And I click the button "Comprobar"
    Then the status says "Acertaste."
    And the page has no accessibility violations

  Scenario: Accessibility of the open settings
    Given I open "/"
    When I open the settings
    Then the page has no accessibility violations

  @lang-en-GB
  Scenario: Accessibility of the open English settings
    Given I open "/en"
    When I open the settings
    Then the page has no accessibility violations

  Scenario: Accessibility of the empty tutor
    Given the tutor says nothing
    And I open "/gravity"
    When I click the button "Pregunta al tutor"
    Then the conversation is visible
    And the page has no accessibility violations

  Scenario: Accessibility of a tutor conversation
    Given the tutor answers "La fuerza se divide entre **cuatro**."
    And I open "/gravity"
    When I ask the tutor "¿Qué pasa si duplico la distancia?"
    Then the conversation shows "cuatro"
    And the page has no accessibility violations

  Scenario: Accessibility of the tutor history
    Given the tutor answers "La fuerza se divide entre **cuatro**."
    And I open "/gravity"
    And I ask the tutor "¿Qué pasa si duplico la distancia?"
    And I click the button "Nueva conversación"
    When I click the button "Historial"
    And I look inside the region "Conversaciones anteriores"
    Then I see the text "¿Qué pasa si duplico la distancia?"
    And the page has no accessibility violations

  Scenario: Accessibility of the offline quiz
    Given the environment has no AI
    And I open "/gravity"
    And I look inside the region "Capítulo I."
    When I click the button "Ponte a prueba"
    Then I see the region "Modo sin IA"
    And the page has no accessibility violations

  Scenario: The skip link is the first stop and moves the focus to the content
    Given I open "/gravity"
    When I press the key "Tab"
    Then the link "Saltar al contenido" has the focus
    When I press the key "Enter"
    Then the main content has the focus

  Scenario: Escape closes the settings and returns the focus to their button
    Given I open "/"
    When I open the settings
    And I press the key "Escape"
    Then I do not see the exact text "Idioma"
    And the button "Ajustes" has the focus

  Scenario Outline: <route> reflows on a 320 pixel screen
    Given I use a screen 320 pixels wide
    When I open "<route>"
    Then the page does not scroll sideways

    Examples:
      | route                |
      | /                    |
      | /gravity             |
      | /orbits              |
      | /orbits/figure-eight |
      | /orbits/explorer     |
      | /bibliography        |
