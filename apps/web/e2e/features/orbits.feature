Feature: Three-body orbit gallery and detail
  Each orbit can be played, nudged and compared with its conserved quantities.

  Scenario: Returning from a detail keeps the filter and the chosen orbit
    Given I open "/orbits"
    When I click the exact text "Inestables"
    And I click the link "Goggles"
    Then the URL matches "/orbits/goggles$"
    And I see the heading "Goggles"
    When I look inside the navigation "Ruta"
    And I click the link "Las seis órbitas"
    Then the option "Inestables" is selected
    And the link "Goggles" has the focus
    And I do not see the link "Moth I"

  Scenario: The plate index opens the neighbouring orbits
    Given I open "/orbits/figure-eight"
    Then the navigation "Ruta" says "2 de 6"
    When I click the link "Órbita siguiente"
    Then I see the heading "Butterfly I"
    When I click the link "Órbita anterior"
    Then I see the heading "Figura de ocho"
    When I look inside the navigation "Índice de láminas"
    And I click the link "Goggles"
    Then I see the heading "Goggles"

  Scenario: Pausing and moving the time slider
    Given I open "/orbits/figure-eight"
    When I click the exact button "Pausar"
    And I press "End" on the slider "Momento de la órbita"
    Then I see the button "Reproducir"
    And I see the text "t = 6,32 de 6,32"

  Scenario: An unstable orbit does not hold up to the nudge
    Given I open "/orbits/lagrange"
    Then the "divergence-verdict" area says "no lo aguanta"

  Scenario: An unknown orbit shows the not-found page
    Given I open "/orbits/no-such-orbit"
    Then I see the heading "Esta página no existe"

  @assessment
  Scenario: The nudge result is locked until the student guesses
    Given I open "/orbits/figure-eight"
    And I look inside the region "Predicción"
    Then the button "Comprobar" is disabled
    When I click the exact text "Seguirá viéndose igual"
    And I click the button "Comprobar"
    Then the status says "Acertaste."
    And the status says "es estable"

  Scenario: The orbit shows its results at once until the assessment mode is on
    Given I open "/orbits/figure-eight"
    Then I do not see the region "Predicción"
    When I click the button "Ajustes"
    And I switch the setting "Predecir antes de ver"
    And I press the key "Escape"
    Then I see the region "Predicción"

  Scenario: The nudge offers to make a prediction in place
    Given I open "/orbits/figure-eight"
    When I click the button "Hacer una predicción"
    Then I see the region "Predicción"
    And I do not see the button "Hacer una predicción"

  Scenario: The angular momentum of the system barely changes
    Given I open "/orbits/figure-eight"
    When I check the hidden option "Momento angular"
    Then I see the text "el total cambia como mucho"

  Scenario: A third body with mass breaks the exact two-body orbit
    Given I open "/orbits"
    Then the "two-body-verdict" area says "Dos cuerpos: una órbita exacta"
    When I press "End" on the slider "Masa del tercer cuerpo"
    Then the "two-body-verdict" area says "Tres cuerpos: sin fórmula"

  Scenario: The history timeline reaches 2017
    Given I open "/orbits"
    Then the list "Historia" contains "2017"

  Scenario: The chosen nudge travels in the link
    Given I open "/orbits/lagrange?nudge=1e-3"
    Then the "divergence-verdict" area says "no lo aguanta"

  Scenario: Showing only the stable orbits
    Given I open "/orbits"
    When I click the exact text "Estables"
    Then I see the link "Figura de ocho"
    And the orbit list does not mention "Goggles"
    And the orbit list does not mention "Lagrange"

  Scenario: Sorting the orbits by period puts the shortest first
    Given I open "/orbits"
    Then the first orbit in the list is "Lagrange"
    When I click the exact text "Periodo"
    Then the first orbit in the list is "Butterfly I"

  Scenario: A gallery card opens the orbit
    Given I open "/orbits"
    When I click the link "Moth I"
    Then the URL matches "/orbits/moth-i$"
    And I see the heading "Moth I"

  Scenario: The orbit record explains its units and gives the initial conditions
    Given I open "/orbits/figure-eight"
    Then I see the text "Unidades del problema"
    And I see the table "Posición y velocidad de cada cuerpo al empezar"
    And I see the text "El punto de partida."

  Scenario: The trails can be switched off
    Given I open "/orbits/figure-eight"
    Then the button "Estelas" is pressed
    When I click the button "Estelas"
    Then the button "Estelas" is not pressed

  Scenario: Choosing a faster speed
    Given I open "/orbits/figure-eight"
    When I pick the choice "2×"
    Then the option "2×" is selected

  Scenario: Resuming a paused orbit
    Given I open "/orbits/figure-eight"
    When I click the exact button "Pausar"
    And I click the exact button "Reproducir"
    Then I see the button "Pausar"

  @assessment
  Scenario: A bigger nudge is written into the link
    Given I open "/orbits/figure-eight"
    And I look inside the region "Predicción"
    When I click the exact text "Seguirá viéndose igual"
    And I click the button "Comprobar"
    And I look at the whole page
    And I pick the choice "Una milésima"
    Then the URL matches "nudge=1e-3"
    And the option "Una milésima" is selected

  Scenario: A collinear start has no net momentum or spin
    Given I open "/orbits/butterfly-i"
    Then I see the exact text "Léelo en la tabla"
    And I see the text "el momento angular total vale 0,000"
    And I see the exact text "A mitad de vuelta, otra vez en línea"

  Scenario: The Lagrange triangle spins as a whole
    Given I open "/orbits/lagrange"
    Then I see the exact text "Un giro rígido"
    And I see the text "vale 2,280"
